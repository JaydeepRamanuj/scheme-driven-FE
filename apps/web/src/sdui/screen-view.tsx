import type { ScreenResponse, SectionEnvelope } from "@overprint/contract"
import { Component, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { SectionRegistry } from "./section-registry.ts"

/** A crash in one section must not take the page with it. */
class SectionBoundary extends Component<{ children: ReactNode; id: string }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  override render() {
    return this.state.failed ? <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">This part couldn't be shown.</p> : this.props.children
  }
}

// #region render-section
/**
 * Draws one section, or its fallback, or nothing.
 *
 * Each section's data is checked here, right before drawing. An unknown type or
 * a wrong shape costs one section. The rest of the screen carries on.
 */
export function RenderSection({ section, registry, onSkipped }: { section: SectionEnvelope; registry: SectionRegistry; onSkipped?: "note" | undefined }): ReactNode {
  const renderer = registry[section.type]
  const parsed = renderer?.schema.safeParse(section.data)
  if (renderer && parsed?.success) {
    const { Component: Section } = renderer
    return <SectionBoundary id={section.id}><Section id={section.id} data={parsed.data as never} /></SectionBoundary>
  }
  if (section.fallback) return <RenderSection section={{ ...section.fallback, id: section.id }} registry={registry} onSkipped={onSkipped} />
  if (onSkipped === "note") {
    return <p className="rounded-lg border border-dashed border-input p-4 text-sm text-muted-foreground">Skipped <code className="font-mono">{section.type}</code>: this build {renderer ? "can't read its data" : "has no such component"}.</p>
  }
  return null
}
// #endregion

/** Width of the container, not of the window: the same screen also appears in small frames. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!ref.current) return
    setWidth(ref.current.clientWidth)
    const observer = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

// #region screen-view
/** The server says where sections go for each form factor. The client says which form factor this is. */
export function ScreenView({ screen, registry, noteSkipped = false }: { screen: ScreenResponse; registry: SectionRegistry; noteSkipped?: boolean }) {
  const [ref, width] = useWidth()
  const layout = width >= 820 ? screen.layouts.wide : screen.layouts.compact
  const byId = new Map(screen.sections.map((section) => [section.id, section]))
  const draw = (ids: string[]) =>
    ids.flatMap((id) => {
      const section = byId.get(id) // absent when the server hid or lost it
      return section ? [<RenderSection key={id} section={section} registry={registry} onSkipped={noteSkipped ? "note" : undefined} />] : []
    })

  return (
    <div ref={ref} className={cn("grid items-start gap-4", layout.side.length > 0 && "grid-cols-[minmax(0,1fr)_19rem]")}>
      {width > 0 && <div className="@container min-w-0 space-y-4">{draw(layout.main)}</div>}
      {width > 0 && layout.side.length > 0 && <div className="@container min-w-0 space-y-4">{draw(layout.side)}</div>}
    </div>
  )
}
// #endregion
