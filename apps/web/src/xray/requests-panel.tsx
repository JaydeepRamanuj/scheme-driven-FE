import { X } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { requestLog, type LoggedRequest } from "@/lib/api.ts"
import { createStore } from "@/lib/store.ts"
import { cn } from "@/lib/utils"
import { Json } from "./json.tsx"

export const requestsOpen = createStore(false)

const size = (bytes: number) => (bytes === 0 ? "0 B" : bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} kB`)

export function StatusCode({ status }: { status: number }) {
  return <span className={cn("font-mono text-xs font-semibold tabular-nums", status === 304 ? "text-rule" : status >= 400 || status === 0 ? "text-destructive" : "text-foreground")}>{status || "ERR"}</span>
}

/** The network tab, narrowed down to what matters for this course. */
export function RequestsPanel() {
  const open = requestsOpen.use()
  const log = requestLog.use()
  const [selected, setSelected] = useState<number | null>(null)
  if (!open) return null
  const current = log.find((entry) => entry.id === selected) ?? log[0]

  return (
    <section aria-label="API requests" className="fixed inset-x-0 bottom-0 z-40 flex h-[min(42vh,26rem)] flex-col border-t-2 border-foreground bg-card shadow-[0_-8px_30px_rgb(0_0_0/0.08)]">
      <header className="flex items-center gap-3 border-b px-4 py-2">
        <h2 className="font-semibold">Requests</h2>
        <p className="hidden text-sm text-muted-foreground sm:block">Every call this page made, newest first. 304 means the server had nothing new to send.</p>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => requestLog.set([])}>Clear</Button>
        <Button variant="ghost" size="icon-sm" aria-label="Close requests" onClick={() => requestsOpen.set(false)}><X /></Button>
      </header>
      {log.length === 0 || !current ? (
        <p className="p-6 text-sm text-muted-foreground">No requests yet. Open a page or change something.</p>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(11rem,26rem)_1fr]">
          <ol className="overflow-y-auto border-r">
            {log.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-current={entry === current}
                  onClick={() => setSelected(entry.id)}
                  className="flex w-full items-center gap-2.5 border-b px-3 py-1.5 text-left text-xs outline-none hover:bg-muted focus-visible:bg-muted aria-[current=true]:bg-secondary"
                >
                  <StatusCode status={entry.status} />
                  <span className="hidden w-11 shrink-0 font-mono text-muted-foreground sm:inline">{entry.method}</span>
                  <span className="min-w-0 flex-1 truncate font-mono" title={decodeURIComponent(entry.path)}>{decodeURIComponent(entry.path)}</span>
                  <span className="hidden shrink-0 text-muted-foreground tabular-nums sm:inline">{size(entry.bytes)}</span>
                </button>
              </li>
            ))}
          </ol>
          <RequestDetail entry={current} />
        </div>
      )}
    </section>
  )
}

function RequestDetail({ entry }: { entry: LoggedRequest }) {
  return (
    <div className="min-w-0 space-y-4 overflow-auto p-4 text-sm">
      <p className="font-mono text-xs break-all">{entry.method} /api{decodeURIComponent(entry.path)} · {entry.ms} ms · {size(entry.bytes)}</p>
      <Section title="Sent headers"><Json value={entry.sentHeaders} /></Section>
      {entry.requestBody !== undefined && <Section title="Sent body"><Json value={entry.requestBody} /></Section>}
      <Section title={entry.status === 304 ? "Response (empty, so this is our saved copy)" : "Response"}><Json value={entry.responseBody} maxLines={40} /></Section>
    </div>
  )
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div><h3 className="mb-1 font-sans text-xs font-semibold text-muted-foreground">{title}</h3>{children}</div>
)
