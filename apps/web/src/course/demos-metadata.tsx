import { describeExpression, evaluate, fieldSchema, withFormulas, type Expression, type Field, type FieldValue, type RawValue, type RawValues } from "@overprint/contract"
import { Check, X } from "lucide-react"
import { useId, useState } from "react"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { Button } from "@/components/ui/button"
import { Field as Row, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useMetadata, useRecords, useStorageView } from "@/lib/queries.ts"
import { cn } from "@/lib/utils"
import { FieldDisplay, rendererFor } from "@/metadata/field-registry.tsx"
import { FieldSessionProvider } from "@/metadata/field-session.ts"
import { RecordForm } from "@/metadata/record-form.tsx"
import { RecordTable } from "@/metadata/record-views.tsx"
import { Ink } from "@/xray/ink.tsx"
import { Json } from "@/xray/json.tsx"

/** Lessons always show the same people, whatever the reader picked in the product. */
export const KESTREL = { tenant: "kestrel", role: "operations", clientVersion: "2026-10-01" } as const
export const MARIGOLD = { tenant: "marigold", role: "manager", clientVersion: "2026-10-01" } as const

export function Choice<T extends string>({ value, onChange, options, label }: { value: T; onChange: (value: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <ToggleGroup type="single" variant="outline" size="sm" aria-label={label} value={value} onValueChange={(next) => next && onChange(next as T)} className="flex-wrap">
      {options.map((option) => <ToggleGroupItem key={option.value} value={option.value} className="bg-card px-3">{option.label}</ToggleGroupItem>)}
    </ToggleGroup>
  )
}

const BUSINESSES = {
  kestrel: { as: KESTREL, object: "shipment", view: "active" },
  marigold: { as: MARIGOLD, object: "appointment", view: "upcoming" },
}

export function TwoBusinesses() {
  const [business, setBusiness] = useState<keyof typeof BUSINESSES>("kestrel")
  const { as, object, view: viewId } = BUSINESSES[business]
  const metadata = useMetadata(object, as)
  const records = useRecords(object, { view: viewId, limit: "4" }, { as })
  const view = metadata.data?.views.find((candidate) => candidate.id === viewId)
  return (
    <div className="space-y-4">
      <Choice label="Business" value={business} onChange={setBusiness} options={[{ value: "kestrel", label: "Kestrel Freight" }, { value: "marigold", label: "Marigold Clinics" }]} />
      <pre className="overflow-x-auto rounded-md bg-secondary px-3 py-2 font-mono text-[13px]">{`<RecordTable metadata={metadata} view={view} records={records} />`}</pre>
      <div className="min-h-56 overflow-hidden rounded-lg border bg-card">
        {metadata.isError ? <ProblemNote error={metadata.error} className="m-3" /> : metadata.data && view && records.data ? <RecordTable metadata={metadata.data} view={view} records={records.data.records} link={(_record, children) => <span className="font-semibold">{children}</span>} /> : <LoadingLines rows={5} />}
      </div>
    </div>
  )
}

const EXAMPLES: { label: string; value: unknown }[] = [
  { label: "A good field", value: { apiName: "priority", label: "Priority", type: "select", options: [{ value: "high", label: "High", tone: "bad" }, { value: "low", label: "Low" }] } },
  { label: "Select without options", value: { apiName: "priority", label: "Priority", type: "select" } },
  { label: "Unknown type", value: { apiName: "score", label: "Score", type: "rating" } },
  { label: "Unsafe name", value: { apiName: "Drop Table", label: "Oops", type: "text" } },
]

export function ContractCheck() {
  const id = useId()
  const [text, setText] = useState(() => JSON.stringify(EXAMPLES[0]!.value, null, 2))
  let result: { ok: true; field: Field } | { ok: false; problems: string[] }
  try {
    const parsed = fieldSchema.safeParse(JSON.parse(text))
    result = parsed.success ? { ok: true, field: parsed.data } : { ok: false, problems: parsed.error.issues.map((issue) => `${issue.path.join(".") || "field"}: ${issue.message}`) }
  } catch {
    result = { ok: false, problems: ["This isn't valid JSON"] }
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{EXAMPLES.map((example) => <Button key={example.label} size="sm" variant="outline" onClick={() => setText(JSON.stringify(example.value, null, 2))}>{example.label}</Button>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <Row><FieldLabel htmlFor={id}>Field definition</FieldLabel><Textarea id={id} spellCheck={false} className="min-h-64 bg-card font-mono text-[13px]" value={text} onChange={(event) => setText(event.target.value)} /></Row>
        <div aria-live="polite" className="space-y-3">
          {result.ok ? (
            <><p className="flex items-center gap-2 font-semibold"><Check className="size-4 text-tone-good" /> Fits the contract</p><p className="text-sm text-muted-foreground">So we can draw it:</p><LiveField key={text} field={result.field} /></>
          ) : (
            <><p className="flex items-center gap-2 font-semibold"><X className="size-4 text-destructive" /> Refused</p><ul className="space-y-1.5 font-mono text-[13px]">{result.problems.map((problem) => <li key={problem}>{problem}</li>)}</ul></>
          )}
        </div>
      </div>
    </div>
  )
}

function LiveField({ field, start = null }: { field: Field; start?: RawValue }) {
  const id = useId()
  const [value, setValue] = useState<RawValue>(start)
  const { Input } = rendererFor(field)
  return <Row><FieldLabel htmlFor={id}>{field.label}</FieldLabel><Input id={id} field={field} value={value} scope={{ [field.apiName]: value }} invalid={false} disabled={false} onChange={setValue} /></Row>
}

export function StorageDemo() {
  const storage = useStorageView("depot")
  const records = useRecords("depot", { limit: "50" }, { as: KESTREL })
  const [slot, setSlot] = useState(3)
  const [rowId, setRowId] = useState<string | null>(null)
  if (storage.isError) return <ProblemNote error={storage.error} />
  if (!storage.data || !records.data) return <LoadingLines rows={6} />
  const { mapping, rows } = storage.data
  const mapped = mapping.find((entry) => entry.slot === slot)
  const record = records.data.records.find((candidate) => candidate.id === (rowId ?? rows[0]?.id))
  return (
    <div className="space-y-5">
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full font-mono text-[13px]">
          <caption className="sr-only">Rows as stored</caption>
          <thead><tr className="border-b text-left text-muted-foreground"><th className="px-3 py-2 font-normal">org</th><th className="px-3 py-2 font-normal">id</th>
            {mapping.map((entry) => <th key={entry.slot} className={cn("p-0 font-normal", entry.slot === slot && "bg-schema-wash text-schema")}><button type="button" aria-pressed={entry.slot === slot} className="w-full px-3 py-2 text-left whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50" onClick={() => setSlot(entry.slot)} onPointerEnter={() => setSlot(entry.slot)}>slot {entry.slot}</button></th>)}</tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.id} className={cn("border-b last:border-0", row.id === record?.id && "bg-muted/60")} onClick={() => setRowId(row.id)}>
              <td className="px-3 py-1.5 text-muted-foreground">{row.org}</td><td className="px-3 py-1.5 text-muted-foreground">{row.id}</td>
              {row.slots.map((value, i) => <td key={i} onPointerEnter={() => setSlot(i)} className={cn("px-3 py-1.5 whitespace-nowrap", i === slot && "bg-schema-wash")}>{value === null ? <span className="text-muted-foreground">null</span> : `"${value}"`}</td>)}
            </tr>))}
          </tbody>
        </table>
      </div>
      <p aria-live="polite" className="text-sm">Slot {slot} is <b className="text-schema">{mapped?.label}</b>, a <b>{mapped?.type}</b>{mapped?.retired && ", no longer in use"}. In another object, slot {slot} means something else.</p>
      {record && <div className="grid gap-4 md:grid-cols-2"><div><h4 className="mb-1.5 text-sm font-semibold">{record.name}, after metadata is applied</h4><div className="rounded-lg border bg-card p-3"><Json value={Object.fromEntries(Object.entries(record.fields).map(([name, field]) => [name, field.value]))} highlight={mapped ? [mapped.field] : []} /></div></div>
        <div><h4 className="mb-1.5 text-sm font-semibold">The mapping</h4><div className="rounded-lg border bg-card p-3"><Json value={Object.fromEntries(mapping.map((entry) => [entry.field, { slot: entry.slot, type: entry.type }]))} maxLines={12} /></div></div></div>}
    </div>
  )
}

const GALLERY: { field: Field; start: RawValue }[] = [
  { field: { apiName: "city", label: "City", type: "text" }, start: "Lyon" },
  { field: { apiName: "weight", label: "Weight", type: "number", unit: "kg" }, start: 2150 },
  { field: { apiName: "price", label: "Price", type: "currency", currency: "EUR" }, start: 2380 },
  { field: { apiName: "status", label: "Status", type: "select", options: [{ value: "ok", label: "On time", tone: "good" }, { value: "late", label: "Delayed", tone: "bad" }] }, start: "late" },
  { field: { apiName: "fragile", label: "Fragile", type: "boolean" }, start: true },
  { field: { apiName: "dueOn", label: "Due", type: "date" }, start: "2026-12-24" },
  { field: { apiName: "carrier", label: "Carrier", type: "reference", to: "carrier" }, start: "car_alba" },
]

/** In the product this text comes from the server. The gallery has no saved record, so it makes its own. */
const sample = (field: Field, value: RawValue): FieldValue => {
  if (value === null) return { value, display: null }
  if (field.type === "currency") return { value, display: new Intl.NumberFormat("en-IE", { style: "currency", currency: field.currency, maximumFractionDigits: 0 }).format(Number(value)) }
  if (field.type === "number") return { value, display: `${Number(value).toLocaleString("en-IE")} ${field.unit ?? ""}`.trim() }
  if (field.type === "select") return { value, display: field.options.find((option) => option.value === value)?.label ?? null }
  if (field.type === "date") return { value, display: new Date(`${value}T00:00:00`).toLocaleDateString("en-IE", { day: "numeric", month: "short", year: "numeric" }) }
  return { value, display: String(value) }
}

function GalleryRow({ field, start }: { field: Field; start: RawValue }) {
  const id = useId()
  const [value, setValue] = useState(start)
  const names = useRecords("carrier", { limit: "20" }, { as: KESTREL, enabled: field.type === "reference" })
  const { Input } = rendererFor(field)
  const shown = field.type === "reference" ? { value, display: names.data?.records.find((record) => record.id === value)?.name ?? null } : sample(field, value)
  const { apiName: _apiName, label, ...definition } = field
  return (
    <li className="grid items-center gap-x-5 gap-y-2 py-4 md:grid-cols-[1.25fr_1fr_0.8fr]">
      <code className="font-mono text-[13px] break-words text-muted-foreground">{JSON.stringify(definition).replaceAll('"', "").replaceAll(",", ", ").replaceAll(":", ": ")}</code>
      <Row><FieldLabel htmlFor={id}>{label}</FieldLabel><Input id={id} field={field} value={value} scope={{ [field.apiName]: value }} invalid={false} disabled={false} onChange={setValue} /></Row>
      <p className="text-sm"><span className="block text-xs text-muted-foreground">Shown as</span><FieldDisplay field={field} value={shown} /></p>
    </li>
  )
}

export const FieldGallery = () => <FieldSessionProvider value={KESTREL}><ul className="divide-y">{GALLERY.map((row) => <GalleryRow key={row.field.apiName} {...row} />)}</ul></FieldSessionProvider>

const WATCHED = ["status", "mode", "leavesOn", "dueOn", "price", "cost"]

export function RulePlayground() {
  const metadata = useMetadata("shipment", KESTREL)
  const id = useId()
  const [values, setValues] = useState<RawValues>({ status: "inTransit", mode: "road", leavesOn: "2026-12-20", dueOn: "2026-12-24", price: 2380, cost: 1890, origin: "dep_lyo", destination: "dep_mil" })
  const [open, setOpen] = useState(0)
  if (metadata.isError) return <ProblemNote error={metadata.error} />
  if (!metadata.data) return <LoadingLines rows={6} />
  const { object, layout } = metadata.data
  const scope = withFormulas(object, values)
  const label = (name: string) => object.fields.find((field) => field.apiName === name)?.label ?? name

  const rules: { title: string; rule: Expression }[] = [
    ...layout.sections.flatMap((section) => section.items).flatMap((item) => (item.visibleWhen !== undefined ? [{ title: `Show "${label(item.field)}"`, rule: item.visibleWhen }] : [])),
    ...object.validationRules.map((rule) => ({ title: `Refuse with "${rule.message}"`, rule: rule.invalidWhen })),
    ...object.fields.flatMap((field) => (field.type === "formula" ? [{ title: `Work out ${field.label}`, rule: field.expression }] : [])),
  ]
  const show = (result: unknown) => (typeof result === "boolean" ? (result ? "yes" : "no") : result === null ? "nothing yet" : typeof result === "number" ? String(Number(result.toFixed(1))) : String(result))

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.35fr]">
      <div className="grid content-start gap-3">
        {WATCHED.map((name) => {
          const field = object.fields.find((candidate) => candidate.apiName === name)!
          const { Input } = rendererFor(field)
          return <Row key={name}><FieldLabel htmlFor={`${id}-${name}`}>{field.label}</FieldLabel><Input id={`${id}-${name}`} field={field} value={values[name] ?? null} scope={scope} invalid={false} disabled={false} onChange={(value) => setValues({ ...values, [name]: value })} /></Row>
        })}
      </div>
      <ul className="space-y-2">
        {rules.map(({ title, rule }, i) => {
          const result = evaluate(rule, scope)
          return (
            <li key={title} className="rounded-lg border bg-card">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-baseline gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="flex-1"><span className="font-semibold">{title}</span><span className="block text-muted-foreground">{describeExpression(rule, label)}</span></span>
                <span className={cn("rounded-sm px-1.5 py-0.5 font-semibold", result === false || result === null ? "text-muted-foreground" : "bg-rule-wash text-rule")}>{show(result)}</span>
              </button>
              {open === i && <div className="border-t px-3.5 py-2.5"><Json value={rule} /></div>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function TwoGates() {
  const metadata = useMetadata("depot", KESTREL)
  const id = useId()
  const [browser, setBrowser] = useState(true)
  const [saved, setSaved] = useState("")
  if (metadata.isError) return <ProblemNote error={metadata.error} />
  if (!metadata.data) return <LoadingLines rows={6} />
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3"><Switch id={id} checked={browser} onCheckedChange={setBrowser} /><label htmlFor={id} className="text-sm font-semibold">Browser checks {browser ? "on: mistakes are caught before sending" : "off: whatever you type is sent"}</label></div>
      <div className="max-w-xl rounded-lg border bg-card p-5"><RecordForm metadata={metadata.data} as={KESTREL} skipBrowserChecks={!browser} onSaved={(record) => setSaved(record.name)} /></div>
      {saved && <p role="status" className="text-sm"><Ink kind="data" from="record.name">{saved}</Ink> was saved. It's now in the product as well.</p>}
    </div>
  )
}
