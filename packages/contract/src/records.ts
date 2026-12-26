import { z } from "zod"

// #region field-value
/**
 * Every field travels as a pair. `value` is what you store and compare.
 * `display` is what you show. Formatting happens once, on the server, so a
 * table, a card and an export can't disagree about how money looks.
 */
export const fieldValueSchema = z.object({
  value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
  display: z.string().nullable(),
})
export type FieldValue = z.infer<typeof fieldValueSchema>
// #endregion

export const recordSchema = z.object({
  id: z.string(),
  object: z.string(),
  name: z.string(),
  /** Goes up with every save. Send it back when editing so stale edits are caught. */
  revision: z.number().int(),
  updatedAt: z.string(),
  fields: z.record(z.string(), fieldValueSchema),
})
export type RecordData = z.infer<typeof recordSchema>

export const recordPageSchema = z.object({
  records: z.array(recordSchema),
  total: z.number().int(),
  nextCursor: z.string().nullable(),
})
export type RecordPage = z.infer<typeof recordPageSchema>

export const historyEntrySchema = z.object({
  id: z.string(),
  at: z.string(),
  role: z.string(),
  kind: z.enum(["created", "updated", "deleted"]),
  record: z.object({ id: z.string(), object: z.string(), name: z.string() }),
  changes: z.array(z.object({ field: z.string(), label: z.string(), from: z.string().nullable(), to: z.string().nullable() })),
})
export type HistoryEntry = z.infer<typeof historyEntrySchema>

// #region problem
/** One error shape for the whole API, following RFC 9457 (problem details). */
export const problemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  /** Keyed by field API name, so any form can place messages without knowing the object. */
  fieldErrors: z.record(z.string(), z.string()).optional(),
})
export type Problem = z.infer<typeof problemSchema>
// #endregion
