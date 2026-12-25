import { z } from "zod"
import { objectBundleSchema } from "./metadata.ts"

export const severitySchema = z.enum(["safe", "warning", "blocked"])
export type Severity = z.infer<typeof severitySchema>

export const changeSchema = z.object({
  severity: severitySchema,
  title: z.string(),
  detail: z.string(),
  field: z.string().optional(),
})
export type Change = z.infer<typeof changeSchema>

export const checkResultSchema = z.object({ changes: z.array(changeSchema), canPublish: z.boolean() })
export type CheckResult = z.infer<typeof checkResultSchema>

export const versionSummarySchema = z.object({
  version: z.number().int(),
  at: z.string(),
  role: z.string(),
  note: z.string(),
  live: z.boolean(),
  changes: z.array(changeSchema),
})
export type VersionSummary = z.infer<typeof versionSummarySchema>

export const studioStateSchema = z.object({
  live: objectBundleSchema,
  draft: objectBundleSchema.nullable(),
  versions: z.array(versionSummarySchema),
  roles: z.array(z.object({ id: z.string(), label: z.string() })),
  objects: z.array(z.object({ apiName: z.string(), label: z.string() })),
})
export type StudioState = z.infer<typeof studioStateSchema>
