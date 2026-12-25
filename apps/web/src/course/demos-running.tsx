import { checkResultSchema, studioStateSchema, type CheckResult, type ObjectBundle, type Severity } from "@overprint/contract"
import { useQuery } from "@tanstack/react-query"
import { Check, CircleSlash, TriangleAlert } from "lucide-react"
import { useState } from "react"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api.ts"
import { useMetadata, useRecord } from "@/lib/queries.ts"
import { cn } from "@/lib/utils"
import { RecordDetails } from "@/metadata/record-views.tsx"
import { removeField, updateField } from "@/studio/draft.ts"
import { KESTREL } from "./demos-metadata.tsx"

const ROLES = [{ id: "operations", label: "Operations lead" }, { id: "dispatcher", label: "Dispatcher" }, { id: "finance", label: "Finance" }]

function RoleCard({ id, label }: { id: string; label: string }) {
  const as = { ...KESTREL, role: id }
  const metadata = useMetadata("shipment", as)
  const detail = useRecord("shipment", "shp_2042", as)
  if (metadata.isError || detail.isError) return <ProblemNote error={metadata.error ?? detail.error} />
  if (!metadata.data || !detail.data) return <LoadingLines rows={6} />
  const { permissions, object, layout } = metadata.data
  const short = { ...metadata.data, layout: { sections: layout.sections.filter((section) => ["what", "money"].includes(section.id)) } }
  return (
    <section aria-label={label} className="rounded-lg border bg-card">
      <header className="border-b px-4 py-3"><h4 className="font-semibold">{label}</h4><p className="text-sm text-muted-foreground">Knows {object.fields.length} fields. {permissions.delete ? "Can edit and delete" : permissions.edit ? "Can edit" : "Can only read"}.</p></header>
      <div className="p-4"><RecordDetails metadata={short} record={detail.data.record} /></div>
    </section>
  )
}

export const Roles = () => <div className="grid gap-4 lg:grid-cols-3">{ROLES.map((role) => <RoleCard key={role.id} {...role} />)}</div>

const visitors = () => Array.from({ length: 48 }, () => crypto.randomUUID().slice(0, 8))

export function ExperimentLab() {
  const [devices, setDevices] = useState(visitors)
  const [asked, setAsked] = useState(1)
  const groups = useQuery({
    queryKey: ["assign", devices, asked],
    queryFn: async () => {
      const names = await Promise.all(devices.map(async (device) => (await api<{ meta: { experiments: Record<string, string> } }>("/screens/home", { as: { ...KESTREL, device }, quiet: true })).meta.experiments["home-lead"]!))
      return new Map(devices.map((device, i) => [device, names[i]!]))
    },
    placeholderData: (previous) => previous,
    staleTime: Infinity,
  })
  if (groups.isError) return <ProblemNote error={groups.error} />
  if (!groups.data) return <LoadingLines rows={3} />
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {[["numbers-first", "Numbers first"], ["work-first", "Late shipments first"]].map(([name, label]) => {
          const members = [...groups.data].filter(([, group]) => group === name)
          return (
            <div key={name} className="rounded-lg border bg-card p-4">
              <p className="flex justify-between font-semibold"><span>{label}</span><span className="tabular-nums">{members.length}</span></p>
              <ul className="mt-3 flex min-h-16 flex-wrap content-start gap-1.5">{members.map(([device]) => <li key={device} title={`Visitor ${device}`} className={cn("size-4 rounded-full", name === "work-first" ? "bg-foreground" : "border-2 border-foreground")}><span className="sr-only">{device}</span></li>)}</ul>
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setAsked(asked + 1)}>Ask again for the same visitors</Button>
        <Button variant="outline" onClick={() => setDevices(visitors())}>New visitors</Button>
        <p role="status" className="text-sm text-muted-foreground">{groups.isFetching ? "Asking…" : asked > 1 ? `Asked ${asked} times. Everyone stayed where they were.` : "Each dot is one visitor."}</p>
      </div>
    </div>
  )
}

const PROPOSALS: { label: string; change: (bundle: ObjectBundle) => ObjectBundle }[] = [
  { label: "Rename a label", change: (bundle) => updateField(bundle, "weight", (field) => ({ ...field, label: "Gross weight" })) },
  { label: "Add an optional field", change: (bundle) => ({ ...bundle, object: { ...bundle.object, fields: [...bundle.object.fields, { apiName: "sealNumber", label: "Seal number", type: "text" }] } }) },
  { label: "Make Notes required", change: (bundle) => updateField(bundle, "notes", (field) => ({ ...field, required: true })) },
  { label: "Remove Weight", change: (bundle) => removeField(bundle, "weight") },
  { label: "Turn Weight into text", change: (bundle) => updateField(bundle, "weight", ({ apiName, label }) => ({ apiName, label, type: "text" })) },
  { label: "Remove Status", change: (bundle) => removeField(bundle, "status") },
]
const icons: Record<Severity, React.ReactNode> = { safe: <Check className="text-tone-good" />, warning: <TriangleAlert className="text-tone-warn" />, blocked: <CircleSlash className="text-destructive" /> }
const words: Record<Severity, string> = { safe: "Safe", warning: "Check first", blocked: "Blocked" }

export function ChangeReview() {
  const [chosen, setChosen] = useState<string | null>(null)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [error, setError] = useState<unknown>(null)

  const propose = async ({ label, change }: (typeof PROPOSALS)[number]) => {
    setChosen(label)
    setError(null)
    try {
      const { live } = await api("/studio/objects/shipment", { as: KESTREL, schema: studioStateSchema })
      setResult(await api("/studio/objects/shipment/check", { method: "POST", body: change(live), as: KESTREL, schema: checkResultSchema }))
    } catch (failure) {
      setResult(null)
      setError(failure)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{PROPOSALS.map((proposal) => <Button key={proposal.label} size="sm" variant={proposal.label === chosen ? "default" : "outline"} onClick={() => void propose(proposal)}>{proposal.label}</Button>)}</div>
      {error !== null && <ProblemNote error={error} />}
      <div aria-live="polite">
        {!result ? !error && <p className="rounded-lg border border-dashed border-input p-6 text-sm text-muted-foreground">Pick a change to see its review.</p> : (
          <>
            <ul className="divide-y rounded-lg border bg-card text-sm">
              {result.changes.map((change, i) => <li key={i} className="grid grid-cols-[1rem_1fr] gap-x-3 px-4 py-2.5 sm:grid-cols-[1rem_6rem_1fr] [&>svg]:mt-0.5 [&>svg]:size-4">{icons[change.severity]}<span className="hidden text-muted-foreground sm:block">{words[change.severity]}</span><div><p className="font-semibold">{change.title}</p><p className="text-muted-foreground">{change.detail}</p></div></li>)}
            </ul>
            <p className="mt-3 text-sm font-semibold">{result.canPublish ? "This could be published." : "This can't be published until the blocked items are gone."}</p>
          </>
        )}
      </div>
    </div>
  )
}
