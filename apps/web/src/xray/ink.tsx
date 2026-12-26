import { useEffect, useState, type ReactNode } from "react"
import { createStore } from "@/lib/store.ts"

export type InkKind = "schema" | "data" | "rule"

export const xrayStore = createStore(false)

/**
 * Marks where a piece of the screen came from. Does nothing visible until
 * X-ray is on. `from` is a path into the API response, shown on hover.
 */
export function Ink({ kind, from, children, className }: { kind: InkKind; from: string; children: ReactNode; className?: string }) {
  return (
    <span data-ink={kind} data-from={from} className={className}>
      {children}
    </span>
  )
}

const NAMES: Record<InkKind, string> = { schema: "Schema", data: "Data", rule: "Rule" }

/** One listener for the whole page, instead of a tooltip per word. */
export function XrayLens() {
  const on = xrayStore.use()
  const [target, setTarget] = useState<{ kind: InkKind; from: string; x: number; y: number } | null>(null)

  useEffect(() => {
    document.documentElement.classList.toggle("xray", on)
    if (!on) return setTarget(null)
    const move = (event: PointerEvent) => {
      const element = (event.target as Element | null)?.closest<HTMLElement>("[data-ink]")
      setTarget(element ? { kind: element.dataset.ink as InkKind, from: element.dataset.from ?? "", x: event.clientX, y: event.clientY } : null)
    }
    document.addEventListener("pointermove", move)
    return () => document.removeEventListener("pointermove", move)
  }, [on])

  if (!on || !target) return null
  return (
    <div
      role="status"
      className="pointer-events-none fixed z-[100] max-w-80 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-lg"
      style={{ left: Math.min(target.x + 14, window.innerWidth - 330), top: Math.min(target.y + 18, window.innerHeight - 60) }}
    >
      <span className="font-semibold">{NAMES[target.kind]}</span> <span className="font-mono break-all opacity-85">{target.from}</span>
    </div>
  )
}
