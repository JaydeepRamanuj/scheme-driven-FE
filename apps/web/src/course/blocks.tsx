import type { Block, BlockOf, BlockType } from "@overprint/contract"
import { ArrowRight, Check, X } from "lucide-react"
import { createContext, useContext, useId, useState, type ReactNode } from "react"
import Markdown from "react-markdown"
import { Link } from "react-router"
import { ProblemNote } from "@/components/problem.tsx"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, requestLog, type LoggedRequest } from "@/lib/api.ts"
import { cn } from "@/lib/utils"
import { Json } from "@/xray/json.tsx"
import { StatusCode } from "@/xray/requests-panel.tsx"
import { CodeBlock, Inline } from "./code-block.tsx"
import { demoRegistry } from "./demo-registry.tsx"

/** Sources are numbered per lesson. Blocks need the numbers for their citations. */
export const CitationContext = createContext<{ id: string; number: number }[]>([])

export function Prose({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("space-y-4 text-[1.0625rem] leading-[1.7] [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_li::marker]:text-muted-foreground [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold", className)}>
      <Markdown components={{ code: ({ children: code }) => <code className="rounded-sm bg-secondary px-1 py-px font-mono text-[0.88em] break-words">{code}</code> }}>{children}</Markdown>
    </div>
  )
}

function ProseBlock({ block }: { block: BlockOf<"prose"> }) {
  return (
    <div id={block.id} className="scroll-mt-20">
      {block.title && <h2 className="mb-3 pt-4 text-2xl font-bold">{block.title}</h2>}
      <Prose>{block.md}</Prose>
    </div>
  )
}

function DemoBlock({ block }: { block: BlockOf<"demo"> }) {
  const Demo = demoRegistry[block.demo]
  return (
    <section aria-label={block.title} className="rounded-xl border-2 border-foreground bg-background">
      <header className="border-b-2 border-foreground px-4 py-3 sm:px-5">
        <h2 className="text-lg font-bold">{block.title}</h2>
        <p className="max-w-prose text-sm text-muted-foreground"><Inline text={block.caption} /></p>
      </header>
      <div className="p-4 sm:p-5">{Demo ? <Demo /> : <p className="text-sm text-muted-foreground">This demo needs a newer version of the page. Reload to get it.</p>}</div>
    </section>
  )
}

function RequestBlock({ block }: { block: BlockOf<"request"> }) {
  const [entry, setEntry] = useState<LoggedRequest | null>(null)
  const [error, setError] = useState<unknown>(null)
  const send = async () => {
    setError(null)
    try {
      await api(block.path, { headers: block.headers, as: { tenant: "kestrel", role: null } })
      setEntry(requestLog.get()[0] ?? null)
    } catch (failure) {
      setError(failure)
    }
  }
  return (
    <section aria-label={block.title} className="rounded-lg border bg-card">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{block.title}</h2>
          <p className="font-mono text-sm break-all text-muted-foreground">GET /api{block.path}</p>
        </div>
        <Button onClick={() => void send()}>{entry ? "Send again" : "Send request"}</Button>
      </div>
      <ul className="list-disc space-y-1 border-t py-3 pr-4 pl-9 text-sm">{block.lookFor.map((hint) => <li key={hint}><Inline text={hint} /></li>)}</ul>
      {error !== null && <ProblemNote error={error} className="m-4" />}
      {entry && (
        <div className="border-t p-4">
          <p className="mb-2 flex gap-3 text-xs text-muted-foreground"><StatusCode status={entry.status} /> {entry.ms} ms, {entry.bytes.toLocaleString()} bytes{entry.status === 304 && ". Nothing changed, so this is the copy we kept"}</p>
          <Json value={entry.responseBody} maxLines={28} />
        </div>
      )}
    </section>
  )
}

export function CompanyBlock({ block, hideName = false }: { block: BlockOf<"company">; hideName?: boolean }) {
  const citations = useContext(CitationContext)
  const Heading = hideName ? "h3" : "h2" // on the Companies page it sits below the company's name
  const numbers = block.sources.flatMap((id) => citations.find((citation) => citation.id === id) ?? [])
  return (
    <section aria-label={`${block.company}: ${block.headline}`} className="border-l-4 border-foreground pl-5">
      {!hideName && <p className="text-sm text-muted-foreground">In practice: {block.company}</p>}
      <Heading className="text-lg font-bold">{block.headline}</Heading>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        {block.points.map((point, i) => (
          <li key={point}><Inline text={point} />{i === block.points.length - 1 && numbers.map(({ id, number }) => <a key={id} href={`#source-${id}`} className="ml-1 rounded-sm align-super text-xs font-semibold underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50" aria-label={`Source ${number}`}>{number}</a>)}</li>
        ))}
      </ul>
      <p className="mt-3"><span className="font-semibold">Our take.</span> <Inline text={block.ourTake} /></p>
    </section>
  )
}

function CompareBlock({ block }: { block: BlockOf<"compare"> }) {
  return (
    <section aria-label={block.title}>
      <h2 className="mb-2 font-semibold">{block.title}</h2>
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow className="hover:bg-transparent">{block.columns.map((column) => <TableHead key={column}>{column}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{block.rows.map((row) => <TableRow key={row[0]}>{row.map((cell, i) => <TableCell key={i} className={cn("min-w-36 align-top whitespace-normal", i === 0 && "font-semibold")}><Inline text={cell} /></TableCell>)}</TableRow>)}</TableBody>
        </Table>
      </div>
    </section>
  )
}

function TryItBlock({ block }: { block: BlockOf<"tryIt"> }) {
  return (
    <section aria-label={block.title} className="rounded-lg bg-secondary p-5">
      <h2 className="font-bold">{block.title}</h2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">{block.steps.map((step) => <li key={step}><Inline text={step} /></li>)}</ol>
      {block.link && <Button asChild className="mt-4"><Link to={block.link.to}>{block.link.label}<ArrowRight data-icon="inline-end" /></Link></Button>}
    </section>
  )
}

function CostsBlock({ block }: { block: BlockOf<"costs"> }) {
  return (
    <section>
      <h2 className="mb-3 pt-4 text-2xl font-bold">What it costs</h2>
      <dl className="space-y-3">{block.items.map((item) => <div key={item.title}><dt className="font-semibold">{item.title}</dt><dd>{item.detail}</dd></div>)}</dl>
    </section>
  )
}

function QuizBlock({ block }: { block: BlockOf<"quiz"> }) {
  const [chosen, setChosen] = useState<number | null>(null)
  const id = useId()
  return (
    <section aria-labelledby={id} className="rounded-lg border bg-card p-5">
      <h2 id={id} className="text-lg font-bold"><Inline text={block.question} /></h2>
      <ul className="mt-3 space-y-2">
        {block.options.map((option, i) => {
          const shown = chosen === i
          return (
            <li key={option.text}>
              <button type="button" aria-expanded={shown} onClick={() => setChosen(shown ? null : i)}
                className={cn("w-full rounded-md border border-input px-3.5 py-2.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50", shown && (option.correct ? "border-tone-good" : "border-destructive"))}>
                <span className="flex items-start gap-2 font-medium">{shown && (option.correct ? <Check className="mt-1 size-4 shrink-0 text-tone-good" aria-label="Right" /> : <X className="mt-1 size-4 shrink-0 text-destructive" aria-label="Not quite" />)}<span><Inline text={option.text} /></span></span>
                {shown && <span className="mt-1 block text-muted-foreground"><Inline text={option.why} /></span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// #region block-registry
/** The third registry in this project, and the same idea again: block type in, component out. */
const blockRegistry: { [T in BlockType]: (props: { block: BlockOf<T> }) => ReactNode } = {
  prose: ProseBlock, code: CodeBlock, demo: DemoBlock, request: RequestBlock, company: CompanyBlock, compare: CompareBlock, tryIt: TryItBlock, costs: CostsBlock, quiz: QuizBlock,
}
// #endregion

export function RenderBlock({ block }: { block: Block }) {
  const Component = blockRegistry[block.type] as (props: { block: Block }) => ReactNode
  return <Component block={block} />
}
