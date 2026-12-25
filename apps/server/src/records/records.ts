import {
  evaluate, validateRecord, variablesIn, withFormulas,
  type Expression, type Field, type HistoryEntry, type RawValue, type RawValues, type RecordData, type RecordPage,
} from "@overprint/contract"
import { canReadField, canReadObject, canWriteField, permissionsFor } from "../metadata/access.ts"
import type { MetadataRegistry, PublishedVersion } from "../metadata/registry.ts"
import type { EventBus } from "../platform/events.ts"
import { forbidden, invalid, notFound, ProblemError } from "../platform/problem.ts"
import type { Session } from "../platform/session.ts"
import { fromCanonical, toCanonical, type FlexRow, type FlexStore } from "./flex-store.ts"
import { formatValue } from "./format.ts"

export interface RecordQuery {
  view?: string | undefined
  q?: string | undefined
  sort?: string | undefined
  direction?: "asc" | "desc" | undefined
  filter?: Expression | undefined
  cursor?: string | undefined
  limit?: number | undefined
}

export const MAX_PAGE = 100

/**
 * Create, read, update and delete for every object there is or ever will be.
 * There is no ShipmentService and no PatientService. This is the only one.
 */
export class RecordService {
  readonly #metadata: MetadataRegistry
  readonly #store: FlexStore
  readonly #events: EventBus
  readonly #history: (HistoryEntry & { org: string })[] = []
  #historyId = 1

  constructor(metadata: MetadataRegistry, store: FlexStore, events: EventBus) {
    this.#metadata = metadata
    this.#store = store
    this.#events = events
  }

  /** The published definition, or 404. An object you can't read looks the same as one that doesn't exist. */
  definition(session: Session, object: string): PublishedVersion {
    const live = this.#metadata.live(session.tenant.id, object)
    if (!live || !canReadObject(session.role, object)) throw notFound(`Object "${object}"`)
    return live
  }

  // #region read-values
  /** Slots plus metadata gives typed values. Formulas are worked out here, so they are never stale. */
  #values(live: PublishedVersion, row: FlexRow): RawValues {
    const slots = this.#metadata.entry(row.org, row.object)!.slots
    const stored: RawValues = {}
    for (const field of live.bundle.object.fields) {
      const slot = slots.get(field.apiName)?.slot
      if (slot !== undefined) stored[field.apiName] = fromCanonical(field, row.slots[slot])
    }
    return withFormulas(live.bundle.object, stored)
  }
  // #endregion

  nameOf = (org: string, object: string, id: string): string | null => {
    const live = this.#metadata.live(org, object)
    const row = this.#store.get(org, object, id)
    if (!live || !row) return null
    const name = this.#values(live, row)[live.bundle.object.nameField]
    return name === null || name === undefined ? id : String(name)
  }

  #format(session: Session, field: Field, value: RawValue) {
    return formatValue(field, value, {
      locale: session.tenant.locale,
      // Being able to read a link doesn't mean being able to read what it points to.
      nameOf: (object, id) => (canReadObject(session.role, object) ? this.nameOf(session.tenant.id, object, id) : "Not visible to you"),
    })
  }

  #present(session: Session, live: PublishedVersion, row: FlexRow, values = this.#values(live, row)): RecordData {
    return {
      id: row.id,
      object: row.object,
      name: String(values[live.bundle.object.nameField] ?? row.id),
      revision: row.revision,
      updatedAt: row.updatedAt,
      fields: Object.fromEntries(
        live.bundle.object.fields
          .filter((field) => canReadField(session.role, field))
          .map((field) => {
            const value = values[field.apiName] ?? null
            return [field.apiName, { value, display: this.#format(session, field, value) }]
          }),
      ),
    }
  }

  // #region query
  query(session: Session, object: string, query: RecordQuery = {}): RecordPage {
    const live = this.definition(session, object)
    const { fields, nameField } = live.bundle.object
    const readable = new Map(fields.filter((field) => canReadField(session.role, field)).map((field) => [field.apiName, field]))
    const view = live.bundle.views.find((candidate) => candidate.id === query.view)

    // Sorting or filtering by a hidden field would reveal it one guess at a time.
    const sort = query.sort ? { field: query.sort, direction: query.direction ?? "asc" } : view?.sort
    const used = [...variablesIn(view?.filter), ...variablesIn(query.filter), ...(sort ? [sort.field] : [])]
    const unknown = used.find((name) => !readable.has(name))
    if (unknown) throw new ProblemError(400, "unknown-field", `There is no field called "${unknown}" on ${object}`)

    let rows = this.#store.scan(session.tenant.id, object).map((row) => ({ row, values: this.#values(live, row) }))
    if (view?.filter !== undefined) rows = rows.filter(({ values }) => evaluate(view.filter!, values))
    if (query.filter !== undefined) rows = rows.filter(({ values }) => evaluate(query.filter!, values))
    if (query.q) {
      const needle = query.q.toLowerCase()
      rows = rows.filter(({ values }) =>
        [...readable.values()].some((field) => this.#format(session, field, values[field.apiName] ?? null)?.toLowerCase().includes(needle)),
      )
    }

    const order = sort ?? { field: nameField, direction: "asc" as const }
    const orderField = readable.get(order.field)
    const sign = order.direction === "desc" ? -1 : 1
    // Selects sort by the order of their options, references by name, the rest by value.
    const sortKey = (values: RawValues) => {
      const value = values[order.field] ?? null
      if (value !== null && orderField?.type === "select") return orderField.options.findIndex((option) => option.value === value)
      if (value !== null && orderField?.type === "reference") return this.#format(session, orderField, value)
      return value
    }
    const keyed = rows.map((entry) => ({ ...entry, key: sortKey(entry.values) }))
    keyed.sort((a, b) => {
      if (a.key === b.key) return a.row.id < b.row.id ? -1 : 1
      if (a.key === null) return 1 // blanks last, in both directions
      if (b.key === null) return -1
      return a.key < b.key ? -sign : sign
    })

    const limit = Math.min(Math.max(query.limit ?? 25, 1), MAX_PAGE)
    const start = query.cursor ? keyed.findIndex(({ row }) => row.id === query.cursor) + 1 : 0
    const page = keyed.slice(start, start + limit)
    return {
      total: keyed.length,
      records: page.map(({ row, values }) => this.#present(session, live, row, values)),
      nextCursor: start + limit < keyed.length ? page.at(-1)!.row.id : null,
    }
  }
  // #endregion

  #row(session: Session, object: string, id: string): FlexRow {
    const row = this.#store.get(session.tenant.id, object, id)
    if (!row) throw notFound(`Record "${id}"`)
    return row
  }

  get(session: Session, object: string, id: string): RecordData {
    const live = this.definition(session, object)
    return this.#present(session, live, this.#row(session, object, id))
  }

  /** The raw values, for server code such as commands. Not filtered by role. */
  rawValues(session: Session, object: string, id: string): RawValues {
    return this.#values(this.definition(session, object), this.#row(session, object, id))
  }

  create(session: Session, object: string, input: RawValues): RecordData {
    const live = this.definition(session, object)
    if (!permissionsFor(session.role, object).create) throw forbidden(`${session.role.label} can't create ${live.bundle.object.labelPlural.toLowerCase()}`)
    const values = this.#accept(session, live, {}, input)
    const row: FlexRow = { org: session.tenant.id, object, id: this.#store.newId(object), revision: 1, updatedAt: new Date().toISOString(), slots: [] }
    this.#write(row, live, values)
    this.#record(session, live, row, "created", {}, values)
    return this.get(session, object, row.id)
  }

  // #region update
  update(session: Session, object: string, id: string, input: RawValues, revision?: number): RecordData {
    const live = this.definition(session, object)
    if (!permissionsFor(session.role, object).edit) throw forbidden(`${session.role.label} can't edit ${live.bundle.object.labelPlural.toLowerCase()}`)
    const row = this.#row(session, object, id)

    // Two people opened the same record. The second save must not quietly undo the first.
    if (revision !== undefined && revision !== row.revision) {
      throw new ProblemError(409, "stale-record", "Someone else changed this record", {
        detail: `You edited revision ${revision}, but revision ${row.revision} is current. Reload to see their changes.`,
      })
    }

    const before = this.#values(live, row)
    const values = this.#accept(session, live, before, input, id)
    const next = { ...row, slots: [...row.slots], revision: row.revision + 1, updatedAt: new Date().toISOString() }
    this.#write(next, live, values)
    this.#record(session, live, next, "updated", before, values)
    return this.get(session, object, id)
  }
  // #endregion

  delete(session: Session, object: string, id: string): void {
    const live = this.definition(session, object)
    if (!permissionsFor(session.role, object).delete) throw forbidden(`${session.role.label} can't delete ${live.bundle.object.labelPlural.toLowerCase()}`)
    const row = this.#row(session, object, id)
    const users = this.#countReferences(session.tenant.id, object, id)
    if (users > 0) {
      throw new ProblemError(409, "in-use", `${this.nameOf(session.tenant.id, object, id)} is still in use`, {
        detail: `${users} other ${users === 1 ? "record points" : "records point"} to it. Change those first.`,
      })
    }
    this.#record(session, live, row, "deleted", {}, this.#values(live, row))
    this.#store.delete(session.tenant.id, object, id)
  }

  // #region accept
  /**
   * The gate every write passes through. The browser runs the same rules, but
   * only for convenience: anyone can call this API without the browser.
   */
  #accept(session: Session, live: PublishedVersion, before: RawValues, input: RawValues, id?: string): RawValues {
    const { object, layout } = live.bundle
    const fields = new Map(object.fields.map((field) => [field.apiName, field]))

    const refused: Record<string, string> = {}
    for (const name of Object.keys(input)) {
      const field = fields.get(name)
      if (!field || !canReadField(session.role, field)) refused[name] = `There is no field called "${name}"`
      else if (!canWriteField(session.role, field)) refused[name] = `${field.label} is read-only for you`
    }
    if (Object.keys(refused).length > 0) throw invalid(refused)

    const values: RawValues = { ...before, ...input }
    const errors = validateRecord(object, layout, values)

    for (const field of object.fields) {
      const value = values[field.apiName] ?? null
      if (value === null || errors[field.apiName]) continue
      if (field.type === "reference" && !this.#store.get(session.tenant.id, field.to, String(value))) {
        errors[field.apiName] = `${field.label} points to a record that doesn't exist`
      }
      if ("unique" in field && field.unique && this.#isTaken(session.tenant.id, live, field.apiName, value, id)) {
        errors[field.apiName] = `Another ${object.label.toLowerCase()} already uses "${value}"`
      }
    }

    // Don't blame someone for a field they aren't allowed to fill in.
    const reportable = Object.entries(errors).filter(([name]) => name === "_record" || canWriteField(session.role, fields.get(name)!))
    if (reportable.length > 0) throw invalid(Object.fromEntries(reportable))
    return values
  }
  // #endregion

  #isTaken(org: string, live: PublishedVersion, field: string, value: RawValue, exceptId?: string) {
    return this.#store.scan(org, live.bundle.object.apiName).some((row) => row.id !== exceptId && this.#values(live, row)[field] === value)
  }

  #countReferences(org: string, object: string, id: string) {
    let count = 0
    for (const live of this.#metadata.list(org)) {
      const pointers = live.bundle.object.fields.filter((field) => field.type === "reference" && field.to === object)
      if (pointers.length === 0) continue
      for (const row of this.#store.scan(org, live.bundle.object.apiName)) {
        const values = this.#values(live, row)
        if (pointers.some((field) => values[field.apiName] === id)) count++
      }
    }
    return count
  }

  #write(row: FlexRow, live: PublishedVersion, values: RawValues) {
    const slots = this.#metadata.entry(row.org, row.object)!.slots
    for (const field of live.bundle.object.fields) {
      const assignment = slots.get(field.apiName)
      if (assignment) row.slots[assignment.slot] = toCanonical(values[field.apiName] ?? null)
    }
    for (let i = 0; i < slots.size; i++) row.slots[i] ??= null
    this.#store.put(row)
  }

  /** Puts seed data in place, skipping permissions but not validation. */
  seed(session: Session, object: string, id: string, input: RawValues) {
    const live = this.definition(session, object)
    const values = this.#accept(session, live, {}, input, id)
    this.#write({ org: session.tenant.id, object, id, revision: 1, updatedAt: new Date().toISOString(), slots: [] }, live, values)
  }

  /** How many existing records would break under a proposed definition. Used by Studio. */
  countWhere(org: string, object: string, test: (values: RawValues) => boolean) {
    const live = this.#metadata.live(org, object)
    return live ? this.#store.scan(org, object).filter((row) => test(this.#values(live, row))).length : 0
  }

  #record(session: Session, live: PublishedVersion, row: FlexRow, kind: HistoryEntry["kind"], before: RawValues, after: RawValues) {
    const changes =
      kind === "updated"
        ? live.bundle.object.fields
            .filter((field) => field.type !== "formula" && (before[field.apiName] ?? null) !== (after[field.apiName] ?? null))
            .map((field) => ({
              field: field.apiName,
              label: field.label,
              from: this.#format(session, field, before[field.apiName] ?? null),
              to: this.#format(session, field, after[field.apiName] ?? null),
            }))
        : []
    this.#history.unshift({
      org: session.tenant.id,
      id: `h${this.#historyId++}`,
      at: new Date().toISOString(),
      role: session.role.label,
      kind,
      record: { id: row.id, object: row.object, name: String(after[live.bundle.object.nameField] ?? row.id) },
      changes,
    })
    this.#history.length = Math.min(this.#history.length, 500)
    this.#events.publish({ kind: "records", tenant: session.tenant.id, object: row.object })
  }

  /** History is data too, so changes to fields you can't read are left out of it. */
  history(session: Session, filter: { object?: string; id?: string; limit?: number } = {}): HistoryEntry[] {
    return this.#history
      .filter((entry) => entry.org === session.tenant.id && canReadObject(session.role, entry.record.object))
      .filter((entry) => (!filter.object || entry.record.object === filter.object) && (!filter.id || entry.record.id === filter.id))
      .slice(0, filter.limit ?? 20)
      .map(({ org: _org, ...entry }) => {
        const fields = this.#metadata.live(session.tenant.id, entry.record.object)?.bundle.object.fields ?? []
        const readable = new Set(fields.filter((field) => canReadField(session.role, field)).map((field) => field.apiName))
        return { ...entry, changes: entry.changes.filter((change) => readable.has(change.field)) }
      })
  }
}
