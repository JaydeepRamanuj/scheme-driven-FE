import { evaluate, optionsFor, type Field, type FieldOf, type FieldType, type FieldValue, type RawValue, type RawValues } from "@overprint/contract"
import { CalendarIcon, Check, Minus } from "lucide-react"
import { useState, type ComponentType, type ReactNode } from "react"
import { ToneLabel } from "@/components/tone.tsx"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { ReferencePicker } from "./reference-picker.tsx"

export interface InputProps<F extends Field = Field> {
  field: F
  value: RawValue
  onChange: (value: RawValue) => void
  /** The rest of the record, for fields whose choices depend on it. */
  scope: RawValues
  id: string
  invalid: boolean
  disabled: boolean
  describedBy?: string
}

interface FieldRenderer<F extends Field> {
  Input: ComponentType<InputProps<F>>
  /** How a saved value looks in a table or on a page. */
  show: (value: FieldValue, field: F) => ReactNode
  align?: "right"
}

const plain = (value: FieldValue) => value.display
const NONE = "__none"

// #region field-registry
/**
 * The heart of the client: one entry per field TYPE, none per field.
 *
 * The mapped type makes this list complete by law. Add a type to the contract
 * and this file stops compiling until someone decides how it looks.
 */
export const fieldRegistry: { [T in FieldType]: FieldRenderer<FieldOf<T>> } = {
  text: { Input: TextInput, show: plain },
  email: { Input: TextInput, show: plain },
  longText: { Input: LongTextInput, show: (value) => <span className="whitespace-pre-wrap">{value.display}</span> },
  number: { Input: NumberInput, show: plain, align: "right" },
  currency: { Input: NumberInput, show: plain, align: "right" },
  boolean: { Input: BooleanInput, show: showBoolean },
  date: { Input: DateInput, show: plain },
  select: { Input: SelectInput, show: showOption },
  reference: { Input: ReferencePicker, show: plain },
  formula: { Input: FormulaOutput, show: plain, align: "right" },
}
// #endregion

/** The one place where the link between a field and its renderer is loosened for TypeScript. */
export const rendererFor = (field: Field) => fieldRegistry[field.type] as unknown as FieldRenderer<Field>

export function FieldDisplay({ field, value }: { field: Field; value: FieldValue | undefined }) {
  if (!value || value.display === null) return <span className="text-muted-foreground" aria-label="Empty">–</span>
  return <>{rendererFor(field).show(value, field)}</>
}

function TextInput({ field, value, onChange, id, invalid, disabled, describedBy }: InputProps<FieldOf<"text"> | FieldOf<"email">>) {
  return (
    <Input id={id} type={field.type === "email" ? "email" : "text"} value={String(value ?? "")} aria-invalid={invalid} aria-describedby={describedBy} disabled={disabled} className="bg-card"
      onChange={(event) => onChange(event.target.value === "" ? null : event.target.value)} />
  )
}

function LongTextInput({ value, onChange, id, invalid, disabled, describedBy }: InputProps<FieldOf<"longText">>) {
  return <Textarea id={id} rows={3} value={String(value ?? "")} aria-invalid={invalid} aria-describedby={describedBy} disabled={disabled} className="bg-card" onChange={(event) => onChange(event.target.value === "" ? null : event.target.value)} />
}

function NumberInput({ field, value, onChange, id, invalid, disabled, describedBy }: InputProps<FieldOf<"number"> | FieldOf<"currency">>) {
  const unit = field.type === "currency" ? field.currency : field.unit
  // Keep what was typed ("12.") until it is a different number.
  const [text, setText] = useState(value === null ? "" : String(value))
  const shown = text !== "" && Number(text) === value ? text : value === null ? (text === "-" ? text : "") : String(value)
  return (
    <InputGroup className="bg-card" data-disabled={disabled}>
      <InputGroupInput id={id} inputMode="decimal" value={shown} aria-invalid={invalid} aria-describedby={describedBy} disabled={disabled} className="tabular-nums"
        onChange={(event) => {
          const next = event.target.value.replace(",", ".")
          if (next !== "" && next !== "-" && !Number.isFinite(Number(next))) return
          setText(next)
          onChange(next === "" || next === "-" ? null : Number(next))
        }} />
      {unit && <InputGroupAddon align="inline-end">{unit}</InputGroupAddon>}
    </InputGroup>
  )
}

function BooleanInput({ value, onChange, id, disabled, describedBy }: InputProps<FieldOf<"boolean">>) {
  return <Switch id={id} checked={value === true} disabled={disabled} aria-describedby={describedBy} onCheckedChange={onChange} />
}

function showBoolean(value: FieldValue) {
  return value.value ? <span className="inline-flex items-center gap-1"><Check className="size-3.5" aria-hidden /> Yes</span> : <span className="inline-flex items-center gap-1 text-muted-foreground"><Minus className="size-3.5" aria-hidden /> No</span>
}

const toIso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

function DateInput({ field, value, onChange, id, invalid, disabled, describedBy }: InputProps<FieldOf<"date">>) {
  const [open, setOpen] = useState(false)
  const date = typeof value === "string" && value ? new Date(`${value}T00:00:00`) : undefined
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" aria-invalid={invalid} aria-describedby={describedBy} disabled={disabled} className={cn("w-full justify-between border-input bg-card font-normal", !date && "text-muted-foreground")}>
          {date ? date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "Choose a date"}
          <CalendarIcon className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar mode="single" captionLayout="dropdown" startMonth={new Date(1920, 0)} endMonth={new Date(new Date().getFullYear() + 5, 11)} {...(date ? { selected: date, defaultMonth: date } : {})}
          onSelect={(next) => { onChange(next ? toIso(next) : null); setOpen(false) }} />
        {!field.required && date && <div className="border-t p-2"><Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => { onChange(null); setOpen(false) }}>Clear</Button></div>}
      </PopoverContent>
    </Popover>
  )
}

function SelectInput({ field, value, onChange, scope, id, invalid, disabled, describedBy }: InputProps<FieldOf<"select">>) {
  const options = optionsFor(field, scope)
  const waiting = options.length === 0
  return (
    <Select value={value === null ? "" : String(value)} onValueChange={(next) => onChange(next === NONE ? null : next)} disabled={disabled || waiting}>
      <SelectTrigger id={id} aria-invalid={invalid} aria-describedby={describedBy} className="w-full bg-card">
        <SelectValue placeholder={waiting ? "Choose the field it depends on first" : "Choose"} />
      </SelectTrigger>
      <SelectContent position="popper">
        {!field.required && value !== null && <SelectItem value={NONE} className="text-muted-foreground">None</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>{option.tone === "neutral" ? option.label : <ToneLabel tone={option.tone}>{option.label}</ToneLabel>}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function showOption(value: FieldValue, field: FieldOf<"select">) {
  const usesTones = field.options.some((option) => option.tone !== "neutral")
  const tone = field.options.find((option) => option.value === value.value)?.tone ?? "neutral"
  return usesTones ? <ToneLabel tone={tone}>{value.display}</ToneLabel> : value.display
}

/** Worked out live from the form, using the same evaluator the server uses. */
function FormulaOutput({ field, scope, id }: InputProps<FieldOf<"formula">>) {
  const result = evaluate(field.expression, scope)
  const text = result === null || result === undefined ? "–" : typeof result === "number" ? `${Number(result.toFixed(1))}${field.unit === "%" ? "%" : field.unit ? ` ${field.unit}` : ""}` : String(result)
  return <output id={id} className="flex h-8 items-center rounded-lg border border-dashed px-2.5 text-sm tabular-nums">{text}</output>
}
