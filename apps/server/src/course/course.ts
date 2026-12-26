import { lessonSchema, type BlockInput, type Decision, type Lesson, type LessonSummary } from "@overprint/contract"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { readRegion } from "./code.ts"
import { partOne } from "./part-1.ts"
import { partTwo } from "./part-2.ts"
import { partThree } from "./part-3.ts"
import { partFour } from "./part-4.ts"
import { projectRoot } from "./root.ts"
import { sources } from "./sources.ts"

export interface LessonDraft extends Omit<LessonSummary, "number"> {
  blocks: BlockInput[]
}

const drafts = [...partOne, ...partTwo, ...partThree, ...partFour]

// #region build-lesson
/** Turns a draft into a finished lesson: reads its code from disk and collects its sources. */
function build(draft: LessonDraft, index: number): Lesson {
  const blocks = draft.blocks.map((block) => {
    if (block.type === "prose") return { ...block, md: block.md.trim() }
    if (block.type === "code") return { ...block, ...readRegion(block.file, block.region) }
    return block
  })
  const cited = new Set(blocks.flatMap((block) => (block.type === "company" ? block.sources : [])))
  for (const id of cited) if (!sources.some((source) => source.id === id)) throw new Error(`Lesson ${draft.slug} cites unknown source "${id}"`)
  return lessonSchema.parse({ ...draft, number: index + 1, blocks, sources: sources.filter((source) => cited.has(source.id)) })
}
// #endregion

export const listLessons = (): LessonSummary[] =>
  drafts.map(({ blocks: _blocks, ...summary }, index) => ({ ...summary, number: index + 1 }))

/** Built on request, so saving a source file shows up in the lesson on the next load. */
export function getLesson(slug: string): Lesson | undefined {
  const index = drafts.findIndex((draft) => draft.slug === slug)
  return index === -1 ? undefined : build(drafts[index]!, index)
}

export function listDecisions(): Decision[] {
  const folder = path.join(projectRoot, "docs/decisions")
  return readdirSync(folder).filter((file) => file.endsWith(".md")).sort().map((file) => {
    const text = readFileSync(path.join(folder, file), "utf8")
    const [, number, title] = text.match(/^# (\d+)\. (.+)$/m) ?? []
    if (!number || !title) throw new Error(`${file} needs a "# 001. Title" heading`)
    return {
      id: number, title,
      status: text.match(/\*\*Status:\*\* (.+)/)?.[1] ?? "accepted",
      md: text.replace(/^# .+\n/, "").replace(/\*\*Status:\*\* .+\n/, "").trim(),
    }
  })
}

/** Everything the course says about companies, gathered in one place. */
export const listCompanies = () =>
  drafts.flatMap((draft, index) =>
    draft.blocks.flatMap((block) => (block.type === "company" ? [{ ...block, lesson: { slug: draft.slug, title: draft.title, number: index + 1 } }] : [])),
  )

/** Source files the course reads at runtime. A deployment has to bring them along. */
export const quotedFiles = () => [...new Set(drafts.flatMap((draft) => draft.blocks.flatMap((block) => (block.type === "code" ? [block.file] : []))))]

export { sources }
