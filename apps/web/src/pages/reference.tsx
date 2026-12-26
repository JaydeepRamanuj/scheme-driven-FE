import { blockSchema } from "@overprint/contract"
import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router"
import { z } from "zod"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { CitationContext, CompanyBlock, Prose } from "@/course/blocks.tsx"
import { api } from "@/lib/api.ts"
import { useDecisions, useSources } from "@/lib/queries.ts"

const companyBlock = blockSchema.options.find((option) => option.shape.type.value === "company") as unknown as z.ZodType<Extract<z.infer<typeof blockSchema>, { type: "company" }>>
const companiesSchema = z.array(z.intersection(companyBlock, z.object({ lesson: z.object({ slug: z.string(), title: z.string(), number: z.number() }) })))

export function CompaniesPage() {
  const companies = useQuery({ queryKey: ["companies"], queryFn: () => api("/companies", { schema: companiesSchema }), staleTime: Infinity })
  const sources = useSources()
  const names = [...new Set(companies.data?.map((entry) => entry.company))]
  const cited = sources.data?.map((source, i) => ({ id: source.id, number: i + 1 })) ?? []
  const full = sources.data?.filter((source) => source.basis === "primary").length ?? "…"
  const error = companies.error ?? sources.error

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">How companies do it</h1>
      <p className="mt-4 max-w-[42rem] text-lg text-muted-foreground">Everything the lessons say about real companies, in one place, with what we copied and what we left out.</p>
      <p className="mt-4 max-w-[42rem] rounded-lg border bg-card p-4 text-sm">{full} of the {sources.data?.length ?? "…"} sources below were read in full. The rest are marked "from a summary", because the site wouldn't open for us. Check those before you quote them.</p>
      {error && <ProblemNote error={error} className="mt-8" />}
      {!companies.data && !error && <div className="mt-8"><LoadingLines rows={8} /></div>}
      <CitationContext value={cited}>
        <div className="mt-10 divide-y border-y">
          {names.map((name) => (
            <section key={name} aria-labelledby={`company-${name}`} className="grid gap-x-10 gap-y-6 py-8 md:grid-cols-[11rem_minmax(0,1fr)]">
              <h2 id={`company-${name}`} className="text-xl font-bold">{name}</h2>
              <div className="max-w-[42rem] space-y-8">
                {companies.data?.filter((entry) => entry.company === name).map((entry) => <div key={entry.headline}><CompanyBlock block={entry} hideName /><p className="mt-3 pl-6 text-sm"><Link to={`/learn/${entry.lesson.slug}`} className="underline underline-offset-4">Lesson {entry.lesson.number}: {entry.lesson.title}</Link></p></div>)}
              </div>
            </section>
          ))}
        </div>
      </CitationContext>
      <section className="mt-10 text-sm">
        <h2 className="text-xl font-bold">Sources</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-6">{sources.data?.map((source) => <li key={source.id} id={`source-${source.id}`} className="scroll-mt-24 target:bg-secondary"><a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{source.title}</a>, {source.publisher}{source.basis === "summary" && <span className="text-muted-foreground"> (from a summary)</span>}</li>)}</ol>
      </section>
    </main>
  )
}

export function DecisionsPage() {
  const decisions = useDecisions()
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Decisions</h1>
      <p className="mt-4 text-lg text-muted-foreground">Every choice that shaped this project, with the options that lost. Each one is a file in <code className="font-mono text-base">docs/decisions</code>.</p>
      {decisions.isError ? <ProblemNote error={decisions.error} className="mt-8" /> : !decisions.data ? <div className="mt-8"><LoadingLines rows={8} /></div> : (
        <><h2 className="sr-only">All decisions</h2><Accordion type="multiple" defaultValue={["001"]} className="mt-8 border-t">
          {decisions.data.map((decision) => (
            <AccordionItem key={decision.id} value={decision.id}>
              <AccordionTrigger className="py-4 text-base"><span className="flex gap-4"><span className="text-muted-foreground tabular-nums">{Number(decision.id)}</span><span className="text-lg font-semibold">{decision.title}</span></span></AccordionTrigger>
              <AccordionContent className="pb-6 sm:pl-8"><Prose className="text-base [&_h2]:mt-5 [&_h2]:text-base [&_pre]:overflow-x-auto">{decision.md}</Prose></AccordionContent>
            </AccordionItem>
          ))}
        </Accordion></>
      )}
    </main>
  )
}
