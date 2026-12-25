import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g

/** Prints JSON with light colouring. Long documents are cut until you ask for the rest. */
export function Json({ value, maxLines = 60, highlight = [] }: { value: unknown; maxLines?: number; highlight?: string[] }) {
  const [full, setFull] = useState(false)
  const lines = useMemo(() => (JSON.stringify(value, null, 2) ?? "undefined").split("\n"), [value])
  const shown = full ? lines : lines.slice(0, maxLines)
  return (
    <div className="font-mono text-[13px] leading-relaxed">
      <pre tabIndex={0} className="overflow-x-auto whitespace-pre">
        {shown.map((line, i) => (
          <div key={i} className={highlight.some((word) => line.includes(`"${word}"`)) ? "-mx-1 rounded-sm bg-schema-wash px-1" : undefined}>
            {colour(line)}
          </div>
        ))}
      </pre>
      {lines.length > maxLines && (
        <Button variant="link" size="xs" className="mt-1 px-0 font-sans" onClick={() => setFull(!full)}>
          {full ? "Show less" : `Show all ${lines.length} lines`}
        </Button>
      )}
    </div>
  )
}

function colour(line: string) {
  const parts: React.ReactNode[] = []
  let last = 0
  for (const match of line.matchAll(TOKEN)) {
    parts.push(<span key={`p${last}`} className="text-muted-foreground">{line.slice(last, match.index)}</span>)
    const [text, string, colon] = match
    const isKey = string !== undefined && colon !== undefined
    parts.push(
      <span key={match.index} className={isKey ? "text-foreground" : "text-(--code-value)"}>{string ?? text}</span>,
      isKey ? <span key={`c${match.index}`} className="text-muted-foreground">{colon}</span> : null,
    )
    last = match.index + text.length
  }
  parts.push(<span key="end" className="text-muted-foreground">{line.slice(last)}</span>)
  return parts
}
