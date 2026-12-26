import { blockSchema } from "@overprint/contract"
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { createApp } from "../src/app.ts"
import { getLesson, listCompanies, listDecisions, listLessons, sources } from "../src/course/course.ts"

const lessons = listLessons().map((summary) => getLesson(summary.slug)!)
const demos = readFileSync(path.resolve(import.meta.dirname, "../../web/src/course/demo-registry.tsx"), "utf8")

describe("the course", () => {
  it.each(lessons.map((lesson) => [lesson.slug, lesson] as const))("%s can be built and has no stale references", (_slug, lesson) => {
    for (const block of lesson.blocks) {
      blockSchema.parse(block)
      if (block.type === "code") expect(block.code.length, `${block.file}#${block.region}`).toBeGreaterThan(20)
      if (block.type === "demo") expect(demos, `demo ${block.demo}`).toContain(`"${block.demo}"`)
      if (block.type === "compare") for (const row of block.rows) expect(row).toHaveLength(block.columns.length)
      if (block.type === "quiz") expect(block.options.filter((option) => option.correct)).toHaveLength(1)
    }
  })

  it("shows requests that work", async () => {
    const app = createApp()
    for (const block of lessons.flatMap((lesson) => lesson.blocks)) {
      if (block.type === "request") expect((await app.request(`/api${block.path}`, { headers: block.headers })).status, block.path).toBe(200)
    }
  })

  it("backs every company claim with a source, and uses every source", () => {
    const cited = new Set(listCompanies().flatMap((company) => company.sources))
    for (const company of listCompanies()) expect(company.sources.length, company.company).toBeGreaterThan(0)
    expect(sources.filter((source) => !cited.has(source.id)).map((source) => source.id)).toEqual([])
  })

  it("lists the decisions in order", () => {
    expect(listDecisions().map((decision) => Number(decision.id))).toEqual(listDecisions().map((_, i) => i + 1))
  })
})
