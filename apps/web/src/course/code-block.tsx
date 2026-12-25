import { useQuery } from "@tanstack/react-query"
import type { BlockOf } from "@overprint/contract"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Loaded only when a lesson with code opens. */
const loadHighlighter = async () => {
  const [{ createHighlighterCore, createCssVariablesTheme }, { createJavaScriptRegexEngine }, tsx] = await Promise.all([import("shiki/core"), import("shiki/engine/javascript"), import("@shikijs/langs/tsx")])
  return createHighlighterCore({ themes: [createCssVariablesTheme({ name: "inks", variablePrefix: "--shiki-", fontStyle: true })], langs: [tsx], engine: createJavaScriptRegexEngine() })
}
let highlighter: ReturnType<typeof loadHighlighter> | undefined

const LONG = 42

export function CodeBlock({ block }: { block: BlockOf<"code"> }) {
  const [open, setOpen] = useState(false)
  const html = useQuery({
    queryKey: ["highlight", block.file, block.region, block.code],
    queryFn: async () => (await (highlighter ??= loadHighlighter())).codeToHtml(block.code, { lang: "tsx", theme: "inks" }),
    staleTime: Infinity,
  })
  const lines = block.code.split("\n").length
  const long = lines > LONG

  return (
    <figure className="overflow-hidden rounded-lg border bg-card">
      <figcaption className="border-b px-4 py-3 text-sm"><Inline text={block.caption} /></figcaption>
      <div className={cn("overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] [&_code]:font-mono [&_pre]:bg-transparent!", long && !open && "max-h-[36rem] overflow-y-hidden mask-b-from-80%")} tabIndex={0} role="region" aria-label={`Code from ${block.file}, line ${block.startLine}`}>
        {html.data ? <div dangerouslySetInnerHTML={{ __html: html.data }} /> : <pre>{block.code}</pre>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-xs text-muted-foreground">
        <span className="font-mono">{block.file}:{block.startLine}</span>
        {long && <Button variant="outline" size="xs" onClick={() => setOpen(!open)}>{open ? "Show less" : `Show all ${lines} lines`}</Button>}
      </div>
    </figure>
  )
}

/** `code` and **bold** inside short strings, without a markdown parser. */
export function Inline({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) =>
    part.startsWith("`") ? <code key={i} className="rounded-sm bg-muted px-1 py-px font-mono text-[0.88em]">{part.slice(1, -1)}</code>
      : part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong>
        : part.startsWith("*") && part.length > 2 ? <em key={i}>{part.slice(1, -1)}</em> : part)
}
