import {
  CURRENT_VERSION, sectionDataSchemas,
  type Field, type ScreenResponse, type SectionData, type SectionEnvelope, type SectionType, type Tone,
} from "@overprint/contract"
import { canReadField, canReadObject } from "../metadata/access.ts"
import { notFound } from "../platform/problem.ts"
import type { Session } from "../platform/session.ts"
import { MAX_PAGE, type RecordService } from "../records/records.ts"
import type { ScreenDefinition, SectionSource } from "./definition.ts"
import { assignVariant } from "./experiments.ts"
import { toClientVersion } from "./versions.ts"

export interface ComposeOptions {
  /** Lab switches used by the course. A real API would not have these. */
  failSection?: string | undefined
  forceVariant?: string | undefined
}

interface BuildContext {
  session: Session
  records: RecordService
  statVariant: "tiles" | "strip"
}

type Built = { [T in SectionType]: { type: T; data: SectionData<T>; fallback?: SectionEnvelope } }[SectionType]
type Resolver<K extends SectionSource["kind"]> = (source: Extract<SectionSource, { kind: K }>, context: BuildContext) => Built | null

/** Only for selects that use tones at all. "Room 1" isn't good or bad, so it gets no mark. */
const toneOf = (field: Field | undefined, value: unknown): Tone | undefined =>
  field?.type === "select" && field.options.some((option) => option.tone !== "neutral") ? field.options.find((option) => option.value === value)?.tone : undefined

const loadToneFor = (share: number): Tone => (share >= 0.9 ? "bad" : share >= 0.75 ? "warn" : "good")

// #region resolvers
/**
 * One resolver per kind of source. Each asks the ordinary record service for
 * data using the caller's session, so permissions apply without extra work.
 * Returning null means "nothing to show for this person".
 */
const resolvers: { [K in SectionSource["kind"]]: Resolver<K> } = {
  banner: ({ kind: _kind, ...source }) => ({
    type: "banner",
    data: { ...source, tone: source.tone ?? "neutral", buttons: (source.buttons ?? []).map((button) => ({ emphasis: "secondary", ...button })) },
  }),

  counts: (source, { session, records, statVariant }) => {
    const items = source.items
      .filter((item) => canReadObject(session.role, item.object))
      .flatMap((item) => {
        const fields = records.definition(session, item.object).bundle.object.fields
        const summed = fields.find((field) => field.apiName === item.sum)
        if (item.sum && (!summed || !canReadField(session.role, summed))) return []
        const page = records.query(session, item.object, { filter: item.filter, limit: MAX_PAGE })
        const value = item.sum ? page.records.reduce((sum, record) => sum + Number(record.fields[item.sum!]?.value ?? 0), 0) : page.total
        const display =
          summed?.type === "currency"
            ? new Intl.NumberFormat(session.tenant.locale, { style: "currency", currency: summed.currency, notation: "compact" }).format(value)
            : new Intl.NumberFormat(session.tenant.locale).format(value)
        return [{
          id: item.id, label: item.label, value, display, hint: item.hint,
          tone: value > 0 ? (item.tone ?? "neutral") : ("neutral" as const),
          action: { type: "navigate" as const, to: { object: item.object, ...(item.view ? { view: item.view } : {}) } },
        }]
      })
    return items.length > 0 ? { type: "statRow", data: { title: source.title, variant: statVariant, items } } : null
  },

  recordList: (source, { session, records }) => {
    if (!canReadObject(session.role, source.object)) return null
    const { fields } = records.definition(session, source.object).bundle.object
    const columns = source.columns.flatMap((name) => fields.find((field) => field.apiName === name && canReadField(session.role, field)) ?? [])
    const page = records.query(session, source.object, { view: source.view, limit: source.limit ?? 5 })
    return {
      type: "recordList",
      data: {
        title: source.title, object: source.object, emptyText: source.emptyText,
        columns: columns.map((field) => ({ field: field.apiName, label: field.label })),
        rows: page.records.map((record) => ({
          id: record.id, name: record.name,
          cells: columns.map((field) => ({ display: record.fields[field.apiName]?.display ?? null, tone: toneOf(field, record.fields[field.apiName]?.value) })),
          action: { type: "navigate", to: { object: source.object, recordId: record.id } },
        })),
        seeAll: { type: "navigate", to: { object: source.object, view: source.view } },
      },
    }
  },

  breakdown: (source, { session, records }) => {
    if (!canReadObject(session.role, source.object)) return null
    const field = records.definition(session, source.object).bundle.object.fields.find((candidate) => candidate.apiName === source.groupBy)
    if (field?.type !== "select" || !canReadField(session.role, field)) return null
    const all = records.query(session, source.object, { limit: MAX_PAGE }).records
    return {
      type: "breakdown",
      data: {
        title: source.title, unit: source.unit, total: all.length,
        parts: field.options.map((option) => ({ id: option.value, label: option.label, tone: option.tone, value: all.filter((record) => record.fields[field.apiName]?.value === option.value).length })),
        action: { type: "navigate", to: { object: source.object } },
      },
    }
  },

  // #region capacity-with-fallback
  capacity: (source, { session, records }) => {
    if (!canReadObject(session.role, source.object)) return null
    const rows = records.query(session, source.object, { limit: MAX_PAGE }).records
      .map((record) => {
        const used = Number(record.fields[source.used]?.value ?? 0)
        const total = Number(record.fields[source.total]?.value ?? 0)
        return { id: record.id, label: record.name, used, total, unit: source.unit, share: total > 0 ? used / total : 0 }
      })
      .sort((a, b) => b.share - a.share)
      .slice(0, source.limit ?? 5)
      .map(({ share, ...row }) => ({ ...row, tone: loadToneFor(share) }))
    if (rows.length === 0) return null
    return {
      type: "capacity",
      data: { title: source.title, rows },
      // The same information, told with a section every client already has.
      fallback: {
        id: "fallback",
        type: "statRow",
        data: { title: source.title, variant: "tiles", items: rows.slice(0, 3).map((row) => ({ id: row.id, label: row.label, value: row.used, display: `${row.used} / ${row.total}`, tone: row.tone })) },
      },
    }
  },
  // #endregion

  activity: (source, { session, records }) => ({
    type: "activity",
    data: {
      title: source.title, emptyText: source.emptyText,
      entries: records.history(session, { limit: source.limit ?? 6 }).map((entry) => ({
        id: entry.id, at: entry.at,
        text: entry.changes[0] ? `${entry.record.name}: ${entry.changes[0].label} set to ${entry.changes[0].to ?? "empty"}` : `${entry.record.name} ${entry.kind}`,
        ...(entry.kind === "deleted" ? {} : { action: { type: "navigate" as const, to: { object: entry.record.object, recordId: entry.record.id } } }),
      })),
    },
  }),

  shortcuts: (source, { session }) => {
    const items = source.items.filter(({ action }) => !("object" in action) || canReadObject(session.role, action.object))
    return items.length > 0 ? { type: "shortcuts", data: { title: source.title, items } } : null
  },
}
// #endregion

// #region compose
/** Turns a screen definition into a response for one particular caller. */
export async function composeScreen(definition: ScreenDefinition | undefined, session: Session, records: RecordService, options: ComposeOptions = {}): Promise<ScreenResponse> {
  if (!definition) throw notFound("Screen")

  const { experiment } = definition
  const variant = experiment && (experiment.variants.find((candidate) => candidate.name === options.forceVariant) ?? assignVariant(experiment.id, session.device, experiment.variants))
  const context: BuildContext = { session, records, statVariant: variant?.statVariant ?? "tiles" }
  const trace: ScreenResponse["meta"]["trace"] = []

  // All sections are built at once, and each one is allowed to fail alone.
  const built = await Promise.all(
    definition.sections.map(async ({ id, source, roles }): Promise<SectionEnvelope | null> => {
      if (roles && !roles.includes(session.role.id)) {
        trace.push({ section: id, status: "hidden", ms: 0, note: `Not for ${session.role.label}` })
        return null
      }
      const started = performance.now()
      const elapsed = () => Math.round((performance.now() - started) * 10) / 10
      try {
        if (options.failSection === id) throw new Error("Failure requested by X-Fail-Section")
        const resolve = resolvers[source.kind] as Resolver<typeof source.kind>
        const section = resolve(source as never, context)
        if (!section) {
          trace.push({ section: id, status: "hidden", ms: elapsed(), note: "Nothing this role may see" })
          return null
        }
        // Check our own output. A bad section should fail here, not in someone's browser.
        const data = sectionDataSchemas[section.type].parse(section.data)
        trace.push({ section: id, status: "ok", ms: elapsed(), note: `Built from "${source.kind}"` })
        return { id, type: section.type, data, ...(section.fallback ? { fallback: section.fallback } : {}) }
      } catch (error) {
        trace.push({ section: id, status: "failed", ms: elapsed(), note: error instanceof Error ? error.message : "Unknown error" })
        return null
      }
    }),
  )

  const screen: ScreenResponse = {
    id: definition.id,
    title: definition.title,
    ...(definition.subtitle ? { subtitle: definition.subtitle } : {}),
    version: CURRENT_VERSION,
    sections: built.filter((section) => section !== null),
    layouts: { wide: variant?.wide ?? definition.layouts.wide, compact: variant?.compact ?? definition.layouts.compact },
    meta: { experiments: experiment && variant ? { [experiment.id]: variant.name } : {}, trace },
  }
  return toClientVersion(screen, session.clientVersion)
}
// #endregion

