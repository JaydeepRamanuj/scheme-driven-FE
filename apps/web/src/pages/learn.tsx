import type { Block } from "@overprint/contract"
import { ArrowRight, Check } from "lucide-react"
import { useMemo } from "react"
import { Navigate, NavLink, useNavigate, useParams } from "react-router"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CitationContext, RenderBlock } from "@/course/blocks.tsx"
import { useLesson, useLessons } from "@/lib/queries.ts"
import { createStore } from "@/lib/store.ts"
import { cn } from "@/lib/utils"

const KEY = "overprint.read"
const load = (): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(saved) ? saved.filter((slug) => typeof slug === "string") : []
  } catch {
    return []
  }
}
/** Which lessons have been finished in this browser. */
export const readStore = createStore<string[]>(load())
readStore.subscribe(() => localStorage.setItem(KEY, JSON.stringify(readStore.get())))

/** Goes to the first lesson you haven't finished. */
export function LearnIndex() {
  const lessons = useLessons()
  const read = readStore.use()
  if (lessons.isError) return <div className="mx-auto max-w-3xl p-6"><ProblemNote error={lessons.error} onRetry={() => void lessons.refetch()} /></div>
  if (!lessons.data) return <div className="mx-auto max-w-3xl p-6"><LoadingLines /></div>
  const next = lessons.data.find((lesson) => !read.includes(lesson.slug)) ?? lessons.data[0]
  return <Navigate to={`/learn/${next?.slug}`} replace />
}

/** Text stays at reading width. Things you operate get more room. */
const WIDE: Block["type"][] = ["demo", "code", "compare", "request"]

export function LessonPage() {
  const { slug = "" } = useParams()
  const lessons = useLessons()
  const lesson = useLesson(slug)
  const read = readStore.use()
  const navigate = useNavigate()
  const citations = useMemo(() => lesson.data?.sources.map((source, i) => ({ id: source.id, number: i + 1 })) ?? [], [lesson.data])
  const next = lessons.data?.find((candidate) => candidate.number === (lesson.data?.number ?? 0) + 1)
  const parts = [...new Set(lessons.data?.map((candidate) => candidate.part))]

  const finish = () => {
    if (!read.includes(slug)) readStore.set([...read, slug])
    void navigate(next ? `/learn/${next.slug}` : "/")
  }

  return (
    <div className="mx-auto grid max-w-[90rem] gap-x-12 px-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label="Lessons" className="hidden py-10 lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] space-y-5 overflow-y-auto pb-6">
          {parts.map((part) => (
            <div key={part}>
              <p className="mb-1 px-2.5 text-sm text-muted-foreground">{part}</p>
              <ol>
                {lessons.data?.filter((candidate) => candidate.part === part).map((candidate) => (
                  <li key={candidate.slug}>
                    <NavLink to={`/learn/${candidate.slug}`} className={({ isActive }) => cn("flex gap-2.5 rounded-md px-2.5 py-1.5 text-sm outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50", isActive && "bg-secondary font-semibold")}>
                      <span className="w-4 shrink-0 text-muted-foreground tabular-nums">{read.includes(candidate.slug) ? <Check className="mt-0.5 size-4" aria-label="Read" /> : candidate.number}</span>{candidate.title}
                    </NavLink>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </nav>

      <main className="min-w-0 py-8 lg:py-10">
        <div className="mb-6 lg:hidden">
          <Select value={slug} onValueChange={(value) => void navigate(`/learn/${value}`)}>
            <SelectTrigger aria-label="Lesson" className="w-full bg-card"><SelectValue placeholder="Lessons" /></SelectTrigger>
            <SelectContent position="popper">{lessons.data?.map((candidate) => <SelectItem key={candidate.slug} value={candidate.slug}>{candidate.number}. {candidate.title}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {lesson.isError ? <ProblemNote error={lesson.error} /> : !lesson.data ? <LoadingLines rows={10} /> : (
          <CitationContext value={citations}>
            <article className="max-w-5xl">
              <header className="mb-8 max-w-[42rem]">
                <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">{lesson.data.title}</h1>
                <p className="mt-4 text-xl leading-relaxed text-muted-foreground">{lesson.data.question}</p>
              </header>
              <div className="space-y-7">
                {lesson.data.blocks.map((block, i) => <div key={`${slug}-${i}`} className={cn(!WIDE.includes(block.type) && "max-w-[42rem]", block.type === "company" && "py-2")}><RenderBlock block={block} /></div>)}
              </div>
              <div className="mt-10 max-w-[42rem]"><Button size="lg" className="h-auto min-h-11 px-5 py-2.5 text-base whitespace-normal" onClick={finish}>{next ? `Next: ${next.title}` : "Finish the course"}<ArrowRight data-icon="inline-end" /></Button></div>
              {lesson.data.sources.length > 0 && (
                <footer className="mt-12 max-w-[42rem] border-t pt-5 text-sm">
                  <h2 className="font-semibold">Sources</h2>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                    {lesson.data.sources.map((source) => <li key={source.id} id={`source-${source.id}`} className="scroll-mt-24 target:bg-secondary"><a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{source.title}</a>, {source.publisher}</li>)}
                  </ol>
                </footer>
              )}
            </article>
          </CitationContext>
        )}
      </main>
    </div>
  )
}
