import { CLIENT_VERSIONS, CURRENT_VERSION, type Action, type ClientVersion, type ObjectBundle, type ScreenResponse } from "@overprint/contract"
import { useId, useState } from "react"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { api, requestLog, type LoggedRequest } from "@/lib/api.ts"
import { useScreen } from "@/lib/queries.ts"
import { cn } from "@/lib/utils"
import { ScreenView } from "@/sdui/screen-view.tsx"
import { registryFor } from "@/sdui/section-registry.ts"
import { ActionProvider, useAction } from "@/sdui/use-actions.tsx"
import { Json } from "@/xray/json.tsx"
import { StatusCode } from "@/xray/requests-panel.tsx"
import { Choice, KESTREL } from "./demos-metadata.tsx"

function Frame({ screen, build, device, noteSkipped = false }: { screen: ScreenResponse; build: ClientVersion; device: "wide" | "phone"; noteSkipped?: boolean }) {
  return (
    <div className={cn("mx-auto max-h-[34rem] overflow-y-auto rounded-xl border border-input bg-background p-4 transition-[max-width] duration-300", device === "phone" ? "max-w-[23rem] rounded-3xl border-4 border-foreground" : "max-w-full")} tabIndex={0} role="region" aria-label="The rendered screen">
      <ScreenView screen={screen} registry={registryFor(build)} noteSkipped={noteSkipped} />
    </div>
  )
}

const statusWord = { ok: "sent", failed: "failed", hidden: "left out", replaced: "rewritten" }

function Trace({ screen }: { screen: ScreenResponse }) {
  return (
    <div>
      <h4 className="mb-1.5 text-sm font-semibold">What the server says it did</h4>
      <ul className="divide-y rounded-lg border bg-card text-sm">
        {screen.meta.trace.map((entry, i) => (
          <li key={i} className="grid grid-cols-[6rem_5rem_1fr] gap-3 px-3.5 py-1.5"><code className="font-mono text-[13px]">{entry.section}</code><span className={cn(entry.status === "failed" && "font-semibold text-destructive", entry.status === "replaced" && "font-semibold")}>{statusWord[entry.status]}</span><span className="text-muted-foreground">{entry.note}</span></li>
        ))}
      </ul>
    </div>
  )
}

const FAILABLE = ["nothing", "numbers", "attention", "statuses", "activity"]

export function SectionsLab() {
  const id = useId()
  const [fail, setFail] = useState("nothing")
  const [device, setDevice] = useState<"wide" | "phone">("wide")
  const screen = useScreen("home", { "X-Force-Variant": "numbers-first", ...(fail === "nothing" ? {} : { "X-Fail-Section": fail }) }, KESTREL)
  return (
    <ActionProvider>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-2"><label htmlFor={id} className="text-sm">Make this fail</label>
            <Select value={fail} onValueChange={setFail}><SelectTrigger id={id} size="sm" className="w-36 bg-card"><SelectValue /></SelectTrigger><SelectContent position="popper">{FAILABLE.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent></Select></div>
          <Choice label="Device" value={device} onChange={setDevice} options={[{ value: "wide", label: "Desktop" }, { value: "phone", label: "Phone" }]} />
        </div>
        {screen.isError ? <ProblemNote error={screen.error} /> : !screen.data ? <LoadingLines rows={8} /> : <><Frame screen={screen.data} build={CURRENT_VERSION} device={device} /><Trace screen={screen.data} /></>}
      </div>
    </ActionProvider>
  )
}

export function OldClients() {
  const id = useId()
  const [build, setBuild] = useState<ClientVersion>("2026-03-01")
  const [honest, setHonest] = useState(true)
  const screen = useScreen("home", { "X-Force-Variant": "numbers-first" }, { ...KESTREL, clientVersion: honest ? build : CURRENT_VERSION })
  const label: Record<ClientVersion, string> = { "2026-03-01": "March build", "2026-06-01": "June build", "2026-10-01": "October build" }
  // Only the sections that differ between builds, so the difference is easy to see.
  const focused = screen.data && { ...screen.data, layouts: { wide: { main: ["numbers", "depots"], side: [] }, compact: { main: ["numbers", "depots"], side: [] } } }
  return (
    <ActionProvider>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Choice label="Client build" value={build} onChange={setBuild} options={CLIENT_VERSIONS.map((version) => ({ value: version, label: label[version] }))} />
          <div className="flex items-center gap-2"><Switch id={id} checked={honest} onCheckedChange={setHonest} /><label htmlFor={id} className="text-sm">Tells the server its version</label></div>
        </div>
        {screen.isError ? <ProblemNote error={screen.error} /> : !focused || !screen.data ? <LoadingLines rows={6} /> : (
          <>
            <Frame screen={focused} build={build} device="wide" noteSkipped />
            <p className="text-sm">{honest
              ? build === CURRENT_VERSION ? "The newest build gets the newest format. Nothing is rewritten." : "The server rewrote its answer for this build. Everything it received, it can draw."
              : build === CURRENT_VERSION ? "The versions match anyway, so this makes no difference." : build === "2026-06-01" ? "The server assumed the newest build. This client has no component for the meters, so it drew the fallback that came with them." : "The server assumed the newest build. Both sections, and even the fallback, are in a format this client can't read, so it skips them. The other sections of the page still appear."}</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div><h4 className="mb-1.5 text-sm font-semibold">One number, as this client received it</h4><div className="rounded-lg border bg-card p-3"><Json value={(screen.data.sections.find((section) => section.id === "numbers")?.data as { items: unknown[] } | undefined)?.items[1]} /></div></div>
              <div><h4 className="mb-1.5 text-sm font-semibold">The depots section</h4><div className="rounded-lg border bg-card p-3"><Json value={screen.data.sections.find((section) => section.id === "depots")} maxLines={14} highlight={["type", "fallback"]} /></div></div>
            </div>
          </>
        )}
      </div>
    </ActionProvider>
  )
}

const ACTIONS: { title: string; action: unknown }[] = [
  { title: "Show a message", action: { type: "showMessage", text: "Hello from the server", tone: "good" } },
  { title: "Open a form", action: { type: "openForm", object: "carrier" } },
  { title: "Run a command, after asking", action: { type: "runCommand", command: "shipment.depart", params: { id: "shp_2047" }, confirm: { title: "Send KF-2047 on its way?", body: "Its status changes to In transit.", confirmLabel: "Mark as departed" } } },
  { title: "Something from the future", action: { type: "playSound", sound: "horn" } },
]

export const ActionLab = () => <ActionProvider><ActionCards /></ActionProvider>

function ActionCards() {
  const run = useAction()
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {ACTIONS.map(({ title, action }) => (
        <li key={title} className="flex flex-col gap-3 rounded-lg border bg-card p-4">
          <div className="flex-1"><h4 className="mb-2 font-semibold">{title}</h4><Json value={action} /></div>
          <Button variant="outline" className="self-start" onClick={() => run(action as Action)}>Run it</Button>
        </li>
      ))}
    </ul>
  )
}

export function EtagLab() {
  const [entries, setEntries] = useState<LoggedRequest[]>([])
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const step = async (work: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (failure) {
      setError(failure)
    }
    setBusy(false)
  }
  const ask = () => step(async () => {
    await api("/metadata/depot", { as: KESTREL })
    const latest = requestLog.get()[0]
    if (latest) setEntries((current) => [latest, ...current].slice(0, 6))
  })
  // A real publish through the real Studio API, on an object other lessons don't depend on.
  const change = () => step(async () => {
    const state = await api<{ live: ObjectBundle; draft: ObjectBundle | null; versions: { version: number }[] }>("/studio/objects/depot", { as: KESTREL })
    if (state.draft) throw new Error("You have an unpublished draft of Depots in Studio. Publish or discard it first.")
    const next = structuredClone(state.live)
    const field = next.object.fields.find((candidate) => candidate.apiName === "city")
    if (field) field.label = field.label === "City" ? "Town or city" : "City"
    await api("/studio/objects/depot/draft", { method: "PUT", body: next, as: KESTREL })
    await api("/studio/objects/depot/publish", { method: "POST", body: { note: "Renamed City, from the caching lesson", basedOn: state.versions[0]!.version }, as: KESTREL })
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2"><Button onClick={() => void ask()} disabled={busy}>Ask for the definition</Button><Button variant="outline" onClick={() => void change()} disabled={busy}>Rename a field and publish</Button></div>
      {error !== null && <ProblemNote error={error} />}
      {entries.length === 0 ? <p className="rounded-lg border border-dashed border-input p-6 text-sm text-muted-foreground">Answers appear here. Ask at least twice.</p> : (
        <ol className="divide-y rounded-lg border bg-card text-sm">
          {entries.map((entry) => (
            <li key={entry.id} className="grid grid-cols-[2.5rem_6rem_1fr] items-baseline gap-3 px-3.5 py-2.5 sm:grid-cols-[2.5rem_6rem_1fr_auto]">
              <StatusCode status={entry.status} /><span className="font-semibold tabular-nums">{entry.bytes.toLocaleString()} bytes</span>
              <span className="text-muted-foreground">{entry.status === 304 ? "Nothing new. We keep using our copy" : entry.sentHeaders["If-None-Match"] ? "It changed, so here is the new one" : "First time, so here is everything"}</span>
              <code className="hidden font-mono text-xs text-muted-foreground sm:block">ETag {entry.etag}</code>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
