import type { Action, SectionData, SectionType } from "@overprint/contract"
import { ArrowRight } from "lucide-react"
import type { ReactNode } from "react"
import { z } from "zod"
import { NamedIcon } from "@/components/icon.tsx"
import { ToneLabel, ToneMark, toneFill, toneText } from "@/components/tone.tsx"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Ink } from "@/xray/ink.tsx"
import { useAction } from "./use-actions.tsx"

export interface SectionProps<D> {
  id: string
  data: D
}
type Section<T extends SectionType> = (props: SectionProps<SectionData<T>>) => ReactNode

function Panel({ id, title, action, children, className }: { id: string; title?: string | undefined; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-label={title ?? id} className={cn("rounded-lg border bg-card", className)}>
      {title && (
        <header className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1">
          <h2 className="font-semibold"><Ink kind="schema" from={`sections[${id}].data.title`}>{title}</Ink></h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

/** Any element that carries an action from the server. */
function Act({ action, children, className }: { action: Action | undefined; children: ReactNode; className?: string }) {
  const run = useAction()
  if (!action) return <div className={className}>{children}</div>
  return <button type="button" onClick={() => run(action)} className={cn("w-full text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}>{children}</button>
}

export const Banner: Section<"banner"> = ({ id, data }) => {
  const run = useAction()
  return (
    <section aria-label={data.title} className="flex flex-wrap items-start gap-x-6 gap-y-3 rounded-lg bg-foreground p-4 text-background">
      <div className="min-w-60 flex-1 space-y-1">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><ToneMark tone={data.tone} className="size-3 text-current" /><Ink kind="schema" from={`sections[${id}].data.title`}>{data.title}</Ink></h2>
        <p className="max-w-prose text-sm opacity-85">{data.body}</p>
      </div>
      {data.buttons.map((button) => <Button key={button.label} variant="secondary" onClick={() => run(button.action)}><Ink kind="rule" from={`sections[${id}].data.buttons › ${button.action.type}`}>{button.label}</Ink></Button>)}
    </section>
  )
}

export const StatRow: Section<"statRow"> = ({ id, data }) => (
  <Panel id={id} title={data.title}>
    <ul className={cn("grid", data.variant === "tiles" ? "grid-cols-2 @2xl:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]" : "divide-y")}>
      {data.items.map((item) => (
        <li key={item.id}><Act action={item.action} className={cn("rounded-md hover:bg-muted/60", data.variant === "tiles" ? "p-4" : "flex items-baseline justify-between gap-4 rounded-none px-4 py-2.5")}>
          <span className="block text-sm text-muted-foreground"><Ink kind="schema" from={`sections[${id}].data.items[${item.id}].label`}>{item.label}</Ink></span>
          <span className={cn("flex items-center gap-2 font-heading font-semibold tabular-nums", data.variant === "tiles" ? "mt-0.5 text-3xl" : "text-xl", item.tone !== "neutral" && toneText[item.tone])}>
            <Ink kind="data" from={`sections[${id}].data.items[${item.id}].display`}>{item.display}</Ink>
          </span>
        </Act></li>
      ))}
    </ul>
  </Panel>
)

export const RecordList: Section<"recordList"> = ({ id, data }) => {
  const run = useAction()
  return (
    <Panel id={id} title={data.title} action={data.seeAll && <Button variant="ghost" size="sm" onClick={() => run(data.seeAll!)}>See all <ArrowRight data-icon="inline-end" /></Button>}>
      {data.rows.length === 0 ? <p className="px-4 pt-1 pb-4 text-sm text-muted-foreground">{data.emptyText}</p> : (
        <ul className="divide-y">
          {data.rows.map((row) => (
            <li key={row.id}>
              <Act action={row.action} className="grid items-baseline gap-x-4 gap-y-0.5 px-4 py-2.5 text-sm hover:bg-muted/60 @lg:grid-cols-[7rem_repeat(auto-fit,minmax(0,1fr))]">
                <span className="font-semibold"><Ink kind="data" from={`sections[${id}].data.rows[${row.id}].name`}>{row.name}</Ink></span>
                {row.cells.map((cell, i) => (
                  <span key={data.columns[i]?.field ?? i} className="truncate">
                    <span className="sr-only">{data.columns[i]?.label}: </span>
                    <Ink kind="data" from={`sections[${id}].data.rows[${row.id}].cells[${data.columns[i]?.field}]`}>{cell.tone ? <ToneLabel tone={cell.tone}>{cell.display}</ToneLabel> : (cell.display ?? "–")}</Ink>
                  </span>
                ))}
              </Act>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export const Shortcuts: Section<"shortcuts"> = ({ id, data }) => (
  <Panel id={id} title={data.title}>
    <ul className="p-1.5">
      {data.items.map((item) => (
        <li key={item.id}>
          <Act action={item.action} className="flex items-center gap-3 rounded-md p-2.5 hover:bg-muted">
            <NamedIcon name={item.icon} className="size-5 shrink-0" />
            <span className="text-sm">
              <span className="block font-semibold"><Ink kind="rule" from={`sections[${id}].data.items[${item.id}] › ${item.action.type}`}>{item.label}</Ink></span>
              <span className="text-muted-foreground">{item.description}</span>
            </span>
          </Act>
        </li>
      ))}
    </ul>
  </Panel>
)

export const Breakdown: Section<"breakdown"> = ({ id, data }) => {
  const parts = data.parts.filter((part) => part.value > 0)
  return (
    <Panel id={id} title={data.title}>
      <div className="space-y-3 px-4 pt-2 pb-4">
        <div className="flex h-3 gap-0.5" role="img" aria-label={parts.map((part) => `${part.label} ${part.value}`).join(", ")}>
          {parts.map((part, i) => <span key={part.id} className={cn("first:rounded-l-sm last:rounded-r-sm", toneFill[part.tone], part.tone === "neutral" && i > 0 && "opacity-45")} style={{ flexGrow: part.value }} />)}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          {parts.map((part) => (
            <li key={part.id} className="flex items-center gap-1.5">
              <ToneMark tone={part.tone} />
              <Ink kind="schema" from={`sections[${id}].data.parts[${part.id}].label`}>{part.label}</Ink>
              <Ink kind="data" from={`sections[${id}].data.parts[${part.id}].value`} className="font-semibold tabular-nums">{part.value}</Ink>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

export const Capacity: Section<"capacity"> = ({ id, data }) => (
  <Panel id={id} title={data.title}>
    <ul className="space-y-3 px-4 pt-2 pb-4 text-sm">
      {data.rows.map((row) => (
        <li key={row.id}>
          <p className="flex justify-between gap-3">
            <Ink kind="data" from={`sections[${id}].data.rows[${row.id}].label`} className="truncate">{row.label}</Ink>
            <span className="shrink-0 text-muted-foreground tabular-nums"><Ink kind="data" from={`sections[${id}].data.rows[${row.id}].used`}>{row.used.toLocaleString()} / {row.total.toLocaleString()}</Ink></span>
          </p>
          <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-muted" role="meter" aria-label={`${row.label}: ${row.used} of ${row.total} ${row.unit}`} aria-valuenow={row.used} aria-valuemin={0} aria-valuemax={row.total}>
            <div className={cn("h-full rounded-sm", toneFill[row.tone])} style={{ width: `${Math.min(100, (row.used / row.total) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  </Panel>
)

const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })

export const Activity: Section<"activity"> = ({ id, data }) => (
  <Panel id={id} title={data.title}>
    {data.entries.length === 0 ? <p className="px-4 pt-1 pb-4 text-sm text-muted-foreground">{data.emptyText}</p> : (
      <ol className="p-1.5 text-sm">
        {data.entries.map((entry) => (
          <li key={entry.id}>
            <Act action={entry.action} className="flex gap-3 rounded-md px-2.5 py-1.5 hover:bg-muted">
              <time dateTime={entry.at} className="shrink-0 text-muted-foreground tabular-nums">{time(entry.at)}</time>
              <Ink kind="data" from={`sections[${id}].data.entries[${entry.id}].text`}>{entry.text}</Ink>
            </Act>
          </li>
        ))}
      </ol>
    )}
  </Panel>
)

// ---- Frozen code from the 2026-03-01 build. Real old clients can't be edited either. ----

export const legacyStatRowSchema = z.object({ title: z.string().optional(), items: z.array(z.object({ id: z.string(), title: z.string(), number: z.number() })) })

export function LegacyStatRow({ id, data }: SectionProps<z.infer<typeof legacyStatRowSchema>>) {
  return (
    <Panel id={id} title={data.title}>
      <ul className="flex flex-wrap gap-x-8 gap-y-2 p-4 text-sm">
        {data.items.map((item) => <li key={item.id}><Ink kind="data" from={`sections[${id}].data.items[${item.id}].number`}><b className="tabular-nums">{item.number}</b></Ink> <Ink kind="schema" from={`sections[${id}].data.items[${item.id}].title`}>{item.title}</Ink></li>)}
      </ul>
    </Panel>
  )
}
