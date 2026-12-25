import { z } from "zod"

export const sourceSchema = z.object({
  id: z.string(),
  publisher: z.string(),
  title: z.string(),
  url: z.url(),
  /** How we read it. "summary" means through search extracts, not the full page. */
  basis: z.enum(["primary", "summary"]),
})
export type Source = z.infer<typeof sourceSchema>

// #region block-schema
/** A lesson is a list of blocks: the same idea as a screen made of sections. */
export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("prose"), id: z.string().optional(), title: z.string().optional(), md: z.string() }),
  z.object({
    type: z.literal("code"),
    file: z.string(),
    region: z.string(),
    caption: z.string(),
    /** Filled in by the server, which reads the real file. */
    code: z.string().default(""),
    startLine: z.number().int().default(1),
  }),
  z.object({
    type: z.literal("request"),
    title: z.string(),
    path: z.string(),
    headers: z.record(z.string(), z.string()).default({}),
    lookFor: z.array(z.string()),
  }),
  z.object({ type: z.literal("demo"), demo: z.string(), title: z.string(), caption: z.string() }),
  z.object({ type: z.literal("company"), company: z.string(), headline: z.string(), points: z.array(z.string()), sources: z.array(z.string()), ourTake: z.string() }),
  z.object({ type: z.literal("compare"), title: z.string(), columns: z.array(z.string()), rows: z.array(z.array(z.string())) }),
  z.object({ type: z.literal("tryIt"), title: z.string(), steps: z.array(z.string()), link: z.object({ label: z.string(), to: z.string() }).optional() }),
  z.object({ type: z.literal("costs"), items: z.array(z.object({ title: z.string(), detail: z.string() })) }),
  z.object({ type: z.literal("quiz"), question: z.string(), options: z.array(z.object({ text: z.string(), correct: z.boolean(), why: z.string() })) }),
])
export type Block = z.infer<typeof blockSchema>
export type BlockInput = z.input<typeof blockSchema>
export type BlockType = Block["type"]
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>
// #endregion

export const lessonSummarySchema = z.object({
  slug: z.string(),
  number: z.number().int(),
  part: z.string(),
  title: z.string(),
  question: z.string(),
  minutes: z.number().int(),
})
export type LessonSummary = z.infer<typeof lessonSummarySchema>

export const lessonSchema = lessonSummarySchema.extend({ blocks: z.array(blockSchema), sources: z.array(sourceSchema) })
export type Lesson = z.infer<typeof lessonSchema>

export const decisionSchema = z.object({ id: z.string(), title: z.string(), status: z.string(), md: z.string() })
export type Decision = z.infer<typeof decisionSchema>

export const storageViewSchema = z.object({
  object: z.string(),
  /** Which slot holds which field. This is the piece clients never see. */
  mapping: z.array(z.object({ slot: z.number().int(), field: z.string(), label: z.string(), type: z.string(), retired: z.boolean() })),
  rows: z.array(z.object({ org: z.string(), object: z.string(), id: z.string(), slots: z.array(z.string().nullable()) })),
})
export type StorageView = z.infer<typeof storageViewSchema>
