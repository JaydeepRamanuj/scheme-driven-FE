import { z } from "zod"
import { apiName, toneSchema } from "./metadata.ts"
import { historyEntrySchema, recordSchema } from "./records.ts"

/** Oldest first. The last one is what the server writes natively. */
export const CLIENT_VERSIONS = ["2026-03-01", "2026-06-01", "2026-10-01"] as const
export type ClientVersion = (typeof CLIENT_VERSIONS)[number]
export const CURRENT_VERSION: ClientVersion = "2026-10-01"

// #region actions
/** Where a link goes, in product terms. The client turns this into a URL. */
export const targetSchema = z.union([
  z.object({ screen: z.string() }),
  z.object({ object: apiName, recordId: z.string().optional(), view: z.string().optional() }),
])
export type Target = z.infer<typeof targetSchema>

/**
 * What a button does, as data.
 *
 * The server picks from this short list and fills in the details. It can't
 * invent behaviour, and `runCommand` names a command rather than a URL, so a
 * response can never point the client at an arbitrary endpoint.
 */
export const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("navigate"), to: targetSchema }),
  z.object({ type: z.literal("openForm"), object: apiName, recordId: z.string().optional() }),
  z.object({
    type: z.literal("runCommand"),
    command: z.string(),
    params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
    confirm: z.object({ title: z.string(), body: z.string(), confirmLabel: z.string() }).optional(),
  }),
  z.object({ type: z.literal("showMessage"), text: z.string(), tone: toneSchema.default("neutral") }),
  z.object({ type: z.literal("refresh"), scope: z.enum(["screen", "records", "all"]) }),
])
export type Action = z.infer<typeof actionSchema>
export type ActionType = Action["type"]

export const commandResultSchema = z.object({ effects: z.array(actionSchema) })
export type CommandResult = z.infer<typeof commandResultSchema>
// #endregion

const buttonSchema = z.object({ label: z.string(), action: actionSchema, emphasis: z.enum(["primary", "secondary"]).default("secondary") })
export type ScreenButton = z.infer<typeof buttonSchema>

const statItem = z.object({
  id: z.string(),
  label: z.string(),
  value: z.number(),
  display: z.string(),
  hint: z.string().optional(),
  tone: toneSchema.default("neutral"),
  action: actionSchema.optional(),
})

// #region section-data
/** One entry per section type. Adding a section means adding a line here first. */
export const sectionDataSchemas = {
  banner: z.object({ eyebrow: z.string().optional(), title: z.string(), body: z.string(), tone: toneSchema.default("neutral"), buttons: z.array(buttonSchema).default([]) }),
  statRow: z.object({ title: z.string().optional(), variant: z.enum(["tiles", "strip"]).default("tiles"), items: z.array(statItem).min(1) }),
  recordList: z.object({
    title: z.string(),
    object: apiName,
    columns: z.array(z.object({ field: apiName, label: z.string() })),
    rows: z.array(z.object({ id: z.string(), name: z.string(), cells: z.array(z.object({ display: z.string().nullable(), tone: toneSchema.optional() })), action: actionSchema })),
    emptyText: z.string(),
    seeAll: actionSchema.optional(),
  }),
  shortcuts: z.object({ title: z.string(), items: z.array(z.object({ id: z.string(), label: z.string(), description: z.string(), icon: z.string(), action: actionSchema })) }),
  breakdown: z.object({ title: z.string(), total: z.number(), unit: z.string(), parts: z.array(z.object({ id: z.string(), label: z.string(), value: z.number(), tone: toneSchema })), action: actionSchema.optional() }),
  activity: z.object({ title: z.string(), entries: z.array(z.object({ id: z.string(), at: z.string(), text: z.string(), action: actionSchema.optional() })), emptyText: z.string() }),
  /** Added in 2026-10-01. Older clients receive its fallback instead. */
  capacity: z.object({ title: z.string(), rows: z.array(z.object({ id: z.string(), label: z.string(), used: z.number(), total: z.number(), unit: z.string(), tone: toneSchema })) }),
} as const
// #endregion
export type SectionType = keyof typeof sectionDataSchemas
export type SectionData<T extends SectionType> = z.infer<(typeof sectionDataSchemas)[T]>

// #region section-envelope
/**
 * The envelope is strict and the contents are not checked here on purpose.
 * One section a client doesn't recognise must not make the whole screen fail,
 * so each section is validated by itself, at the moment it is drawn.
 */
export const sectionEnvelopeSchema = z.object({
  id: z.string(),
  type: z.string(),
  data: z.unknown(),
  /** What to draw when `type` is unknown. Built from older section types. */
  get fallback() {
    return sectionEnvelopeSchema.optional()
  },
})
export type SectionEnvelope = z.infer<typeof sectionEnvelopeSchema>

/** Sections say what exists. Layouts say where it goes, once per form factor. */
const arrangementSchema = z.object({ main: z.array(z.string()), side: z.array(z.string()).default([]) })

export const screenResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  version: z.string(),
  sections: z.array(sectionEnvelopeSchema),
  layouts: z.object({ wide: arrangementSchema, compact: arrangementSchema }),
  meta: z.object({
    experiments: z.record(z.string(), z.string()),
    /** Why each section is here and what it cost. In production, staff only. */
    trace: z.array(z.object({ section: z.string(), status: z.enum(["ok", "failed", "hidden", "replaced"]), ms: z.number(), note: z.string() })),
  }),
})
export type ScreenResponse = z.infer<typeof screenResponseSchema>
// #endregion

/** A record plus what this caller may do with it right now, decided by the server. */
export const recordDetailSchema = z.object({
  record: recordSchema,
  buttons: z.array(buttonSchema),
  history: z.array(historyEntrySchema),
})
export type RecordDetail = z.infer<typeof recordDetailSchema>
