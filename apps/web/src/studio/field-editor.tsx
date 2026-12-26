import { describeExpression, expressionSchema, type Expression, type Field, type FieldOf, type ObjectBundle, type StudioState, type Tone } from "@overprint/contract"
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import { ToneLabel } from "@/components/tone.tsx"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field as Row, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { itemFor, moveField, readSimpleRule, removeField, renameField, toApiName, TYPE_LABELS, updateField, updateItem, writeSimpleRule } from "./draft.ts"

interface Props {
  draft: ObjectBundle
  field: Field
  state: StudioState
  isNew: boolean
  onChange: (draft: ObjectBundle, selected?: string | null) => void
}

const TONES: Tone[] = ["neutral", "info", "good", "warn", "bad"]
const TONE_LABELS: Record<Tone, string> = { neutral: "Neutral", info: "In progress", good: "Good", warn: "Careful", bad: "Problem" }

function Pick({ value, onChange, options, id, label, className }: { value: string; onChange: (value: string) => void; options: { value: string; label: ReactNode }[]; id?: string; label?: string; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger {...(id ? { id } : {})} aria-label={label} className={className ?? "w-full"}><SelectValue placeholder="Choose" /></SelectTrigger>
      <SelectContent position="popper">{options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
    </Select>
  )
}

export function FieldEditor({ draft, field, state, isNew, onChange }: Props) {
  const id = useId()
  const set = (patch: Partial<Field>) => onChange(updateField(draft, field.apiName, (current) => ({ ...current, ...patch }) as Field))
  const taken = draft.object.fields.filter((other) => other !== field).map((other) => other.apiName)
  const isName = draft.object.nameField === field.apiName
  const placed = itemFor(draft, field.apiName)

  const relabel = (label: string) => {
    // Until a field is published its API name follows the label. After that it never moves.
    const next = updateField(draft, field.apiName, (current) => ({ ...current, label }))
    if (!isNew) return onChange(next)
    const apiName = toApiName(label, taken)
    onChange(renameField(next, field.apiName, apiName), apiName)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2">
        <div><h2 className="text-lg font-semibold">{field.label || "Untitled field"}</h2><p className="text-sm text-muted-foreground">{TYPE_LABELS[field.type]}</p></div>
        <div className="flex gap-1">
          <Button variant="outline" size="icon-sm" aria-label="Move up on the form" onClick={() => onChange(moveField(draft, field.apiName, -1))}><ArrowUp /></Button>
          <Button variant="outline" size="icon-sm" aria-label="Move down on the form" onClick={() => onChange(moveField(draft, field.apiName, 1))}><ArrowDown /></Button>
          <Button variant="outline" size="icon-sm" aria-label="Remove field" disabled={isName} title={isName ? "The name field titles every record, so it stays" : undefined} onClick={() => onChange(removeField(draft, field.apiName), null)}><Trash2 /></Button>
        </div>
      </div>

      <Row><FieldLabel htmlFor={`${id}-label`}>Label</FieldLabel><Input id={`${id}-label`} value={field.label} maxLength={60} onChange={(event) => relabel(event.target.value)} /></Row>
      <Row>
        <FieldLabel htmlFor={`${id}-api`}>API name</FieldLabel>
        <Input id={`${id}-api`} className="font-mono" value={field.apiName} readOnly={!isNew} disabled={!isNew}
          onChange={(event) => { const name = event.target.value.replace(/[^a-zA-Z0-9]/g, "").replace(/^[^a-z]+/, "").slice(0, 40); if (name && !taken.includes(name)) onChange(renameField(draft, field.apiName, name), name) }} />
        <FieldDescription>{isNew ? "Permanent once published. Code and integrations rely on it." : "Permanent. Rename the label as often as you like instead."}</FieldDescription>
      </Row>
      <Row><FieldLabel htmlFor={`${id}-help`}>Help text</FieldLabel><Input id={`${id}-help`} value={field.helpText ?? ""} maxLength={200} onChange={(event) => set({ helpText: event.target.value || undefined })} /></Row>

      <TypeSettings field={field} state={state} set={set} id={id} label={(name) => draft.object.fields.find((other) => other.apiName === name)?.label ?? name} />

      {field.type !== "formula" && field.type !== "boolean" && (
        <Row orientation="horizontal"><FieldLabel htmlFor={`${id}-req`}>Required</FieldLabel><Switch id={`${id}-req`} checked={Boolean(field.required)} disabled={isName} onCheckedChange={(required) => set({ required: required || undefined })} /></Row>
      )}
      {placed && !isName && <RuleBuilder draft={draft} field={field} rule={placed.visibleWhen} onChange={(visibleWhen) => onChange(updateItem(draft, field.apiName, ({ visibleWhen: _old, ...item }) => (visibleWhen === undefined ? item : { ...item, visibleWhen })))} />}
      {!isName && <AccessEditor field={field} roles={state.roles} set={set} />}
    </div>
  )
}

const optionalNumber = (text: string) => (text.trim() === "" || !Number.isFinite(Number(text)) ? undefined : Number(text))

function TypeSettings({ field, state, set, id, label }: { field: Field; state: StudioState; set: (patch: Partial<Field>) => void; id: string; label: (name: string) => string }) {
  switch (field.type) {
    case "select":
      return <OptionsEditor key={field.apiName} field={field} set={set} />
    case "reference":
      return <Row><FieldLabel htmlFor={`${id}-to`}>Links to</FieldLabel><Pick id={`${id}-to`} value={field.to} onChange={(to) => set({ to })} options={state.objects.map((object) => ({ value: object.apiName, label: object.label }))} /></Row>
    case "currency":
      return <Row><FieldLabel htmlFor={`${id}-cur`}>Currency</FieldLabel><Pick id={`${id}-cur`} value={field.currency} onChange={(currency) => set({ currency })} options={["EUR", "GBP", "USD", "INR", "JPY"].map((code) => ({ value: code, label: code }))} /></Row>
    case "number":
      return (
        <div className="grid grid-cols-3 gap-3">
          <Row><FieldLabel htmlFor={`${id}-unit`}>Unit</FieldLabel><Input id={`${id}-unit`} value={field.unit ?? ""} onChange={(event) => set({ unit: event.target.value || undefined })} /></Row>
          <Row><FieldLabel htmlFor={`${id}-min`}>Lowest</FieldLabel><Input id={`${id}-min`} type="number" value={field.min ?? ""} onChange={(event) => set({ min: optionalNumber(event.target.value) })} /></Row>
          <Row><FieldLabel htmlFor={`${id}-max`}>Highest</FieldLabel><Input id={`${id}-max`} type="number" value={field.max ?? ""} onChange={(event) => set({ max: optionalNumber(event.target.value) })} /></Row>
        </div>
      )
    case "formula":
      return <FormulaEditor key={field.apiName} field={field} set={set} id={id} label={label} />
    default:
      return null
  }
}

function OptionsEditor({ field, set }: { field: FieldOf<"select">; set: (patch: Partial<Field>) => void }) {
  const { options } = field
  // Saved options keep their value when relabelled, because records store the value.
  const [saved] = useState(() => new Set(options.map((option) => option.value)))
  const update = (index: number, patch: Partial<(typeof options)[number]>) => set({ options: options.map((option, i) => (i === index ? { ...option, ...patch } : option)) })
  const taken = (index: number) => options.filter((_, i) => i !== index).map((option) => option.value)
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-medium">Options</legend>
      {options.map((option, i) => (
        <div key={i} className="flex gap-2">
          <Input aria-label={`Option ${i + 1}`} value={option.label} aria-invalid={option.label === ""} onChange={(event) => { const next = event.target.value; update(i, saved.has(option.value) ? { label: next } : { label: next, value: toApiName(next, taken(i)) }) }} />
          <Pick label={`Tone of option ${i + 1}`} className="w-36 shrink-0" value={option.tone} onChange={(tone) => update(i, { tone: tone as Tone })} options={TONES.map((tone) => ({ value: tone, label: <ToneLabel tone={tone}>{TONE_LABELS[tone]}</ToneLabel> }))} />
          <Button variant="ghost" size="icon" aria-label={`Remove ${option.label}`} disabled={options.length === 1} onClick={() => set({ options: options.filter((_, index) => index !== i) })}><X /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => set({ options: [...options, { value: toApiName("New option", options.map((option) => option.value)), label: "New option", tone: "neutral" }] })}><Plus data-icon="inline-start" /> Add option</Button>
    </fieldset>
  )
}

function FormulaEditor({ field, set, id, label }: { field: FieldOf<"formula">; set: (patch: Partial<Field>) => void; id: string; label: (name: string) => string }) {
  const [text, setText] = useState(() => JSON.stringify(field.expression, null, 2))
  const [error, setError] = useState("")
  return (
    <Row data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={`${id}-formula`}>Expression</FieldLabel>
      <Textarea id={`${id}-formula`} rows={8} className="font-mono text-xs" value={text} aria-invalid={Boolean(error)}
        onChange={(event) => {
          setText(event.target.value)
          try {
            set({ expression: expressionSchema.parse(JSON.parse(event.target.value)) })
            setError("")
          } catch {
            setError("Not a valid expression yet. The last valid one is still in use.")
          }
        }} />
      {error ? <FieldError>{error}</FieldError> : <FieldDescription>Reads as: {describeExpression(field.expression, label)}</FieldDescription>}
    </Row>
  )
}

function RuleBuilder({ draft, field, rule, onChange }: { draft: ObjectBundle; field: Field; rule: Expression | undefined; onChange: (rule: Expression | undefined) => void }) {
  const id = useId()
  const candidates = draft.object.fields.filter((other): other is FieldOf<"select"> | FieldOf<"boolean"> => other.apiName !== field.apiName && (other.type === "select" || other.type === "boolean"))
  const simple = readSimpleRule(rule)
  const label = (name: string) => draft.object.fields.find((other) => other.apiName === name)?.label ?? name
  const start = (other: (typeof candidates)[number]) => onChange(writeSimpleRule({ field: other.apiName, op: "eq", value: other.type === "boolean" ? true : other.options[0]!.value }))
  if (candidates.length === 0) return null

  return (
    <fieldset className="space-y-2">
      <Row orientation="horizontal"><FieldLabel htmlFor={`${id}-on`}>Only show sometimes</FieldLabel><Switch id={`${id}-on`} checked={rule !== undefined} onCheckedChange={(on) => (on ? start(candidates[0]!) : onChange(undefined))} /></Row>
      {simple === "complex" && rule !== undefined && <p className="text-sm text-muted-foreground">Shown when {describeExpression(rule, label)}</p>}
      {simple && simple !== "complex" && (() => {
        const source = candidates.find((other) => other.apiName === simple.field)
        return (
          <div className="grid grid-cols-[1fr_5.5rem_1fr] gap-2">
            <Pick label="Field to check" value={simple.field} onChange={(name) => start(candidates.find((other) => other.apiName === name)!)} options={candidates.map((other) => ({ value: other.apiName, label: other.label }))} />
            <Pick label="Comparison" value={simple.op} onChange={(op) => onChange(writeSimpleRule({ ...simple, op: op as "eq" | "neq" }))} options={[{ value: "eq", label: "is" }, { value: "neq", label: "is not" }]} />
            {source?.type === "select"
              ? <Pick label="Value" value={String(simple.value)} onChange={(value) => onChange(writeSimpleRule({ ...simple, value }))} options={source.options.map((option) => ({ value: option.value, label: option.label }))} />
              : <Pick label="Value" value={String(simple.value)} onChange={(value) => onChange(writeSimpleRule({ ...simple, value: value === "true" }))} options={[{ value: "true", label: "Yes" }, { value: "false", label: "No" }]} />}
          </div>
        )
      })()}
    </fieldset>
  )
}

function AccessEditor({ field, roles, set }: { field: Field; roles: StudioState["roles"]; set: (patch: Partial<Field>) => void }) {
  const id = useId()
  const everyone = roles.map((role) => role.id)
  const readers = field.access?.read ?? everyone
  const toggle = (role: string, on: boolean) => {
    const read = everyone.filter((candidate) => (candidate === role ? on : readers.includes(candidate)))
    if (read.length === 0) return
    const write = field.access?.write?.filter((candidate) => read.includes(candidate))
    const all = read.length === everyone.length
    set({ access: all && !write ? undefined : { ...(all ? {} : { read }), ...(write ? { write } : {}) } })
  }
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-medium">Who can see it</legend>
      {roles.map((role) => (
        <div key={role.id} className="flex items-center gap-2 text-sm">
          <Checkbox id={`${id}-${role.id}`} checked={readers.includes(role.id)} onCheckedChange={(on) => toggle(role.id, on === true)} />
          <label htmlFor={`${id}-${role.id}`}>{role.label}</label>
        </div>
      ))}
    </fieldset>
  )
}
