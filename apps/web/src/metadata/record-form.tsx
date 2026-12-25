import { defaultsFor, isRequired, isVisible, validateRecord, withFormulas, optionsFor, type MetadataResponse, type RawValue, type RawValues, type RecordData } from "@overprint/contract"
import { useId, useMemo, useState, type FocusEvent, type FormEvent } from "react"
import { ProblemNote } from "@/components/problem.tsx"
import { Button } from "@/components/ui/button"
import { Field as FieldRow, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { ApiProblem, problemOf } from "@/lib/api.ts"
import { saveRecord, type SessionOverride } from "@/lib/queries.ts"
import { cn } from "@/lib/utils"
import { Ink } from "@/xray/ink.tsx"
import { rendererFor } from "./field-registry.tsx"
import { FieldSessionProvider } from "./field-session.ts"

interface Props {
  metadata: MetadataResponse
  record?: RecordData | undefined
  onSaved?: (record: RecordData) => void
  onCancel?: () => void
  as?: SessionOverride | undefined
  /** Lesson switch: send whatever was typed and let the server object. */
  skipBrowserChecks?: boolean
  /** Studio switch: draw the form but never send it. */
  previewOnly?: boolean
}

const valuesOf = (metadata: MetadataResponse, record?: RecordData): RawValues =>
  record ? Object.fromEntries(metadata.object.fields.map((field) => [field.apiName, record.fields[field.apiName]?.value ?? null])) : defaultsFor(metadata.object)

// #region record-form
/**
 * The only form in the product. It knows how to walk a layout. It doesn't
 * know what a shipment is, and no `if (object === "shipment")` may appear here.
 */
export function RecordForm({ metadata, record: latest, onSaved, onCancel, as, skipBrowserChecks = false, previewOnly = false }: Props) {
  const { object, layout, readOnlyFields } = metadata
  const formId = useId()
  // Keep the record as it was when the form opened. If a live update replaced it
  // underneath, we'd send the newest revision and hide a real edit conflict.
  const [record] = useState(latest)
  const initial = useMemo(() => valuesOf(metadata, record), [metadata, record])
  const [edited, setEdited] = useState<RawValues>({})
  const [touched, setTouched] = useState<Set<string>>(new Set())
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [failure, setFailure] = useState<unknown>(null)
  const [saving, setSaving] = useState(false)

  const values: RawValues = { ...initial, ...edited }
  const scope = withFormulas(object, values)
  const browserErrors = validateRecord(object, layout, values)
  const fields = new Map(object.fields.map((field) => [field.apiName, field]))

  const change = (name: string, value: RawValue) => {
    const next = { ...edited, [name]: value }
    // Changing "Transport" to rail makes "Express" meaningless, so clear it.
    for (const field of object.fields) {
      if (field.type !== "select" || field.dependsOn?.field !== name) continue
      const current = next[field.apiName] ?? initial[field.apiName] ?? null
      if (current !== null && !optionsFor(field, { ...initial, ...next }).some((option) => option.value === current)) next[field.apiName] = null
    }
    setEdited(next)
    setServerErrors(({ [name]: _cleared, ...rest }) => rest)
  }

  /**
   * Show a field's error once someone has edited it and moved on. Not when they
   * are on their way to the submit button: the message would push the button
   * down between press and release, and the click would miss.
   */
  const leave = (name: string, event: FocusEvent) => {
    const toSubmit = event.relatedTarget instanceof HTMLButtonElement && event.relatedTarget.type === "submit"
    if (name in edited && !toSubmit) setTouched((current) => new Set(current).add(name))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    setFailure(null)
    if (previewOnly) return
    const firstProblem = Object.keys(browserErrors)[0]
    if (firstProblem && !skipBrowserChecks) {
      document.getElementById(`${formId}-${firstProblem}`)?.focus()
      return
    }
    // Send only what changed (or, for a new record, what has a value).
    const payload = Object.fromEntries(
      Object.entries(record ? edited : values).filter(([name, value]) => {
        const field = fields.get(name)
        if (!field || field.type === "formula" || readOnlyFields.includes(name)) return false
        return record ? value !== initial[name] : value !== null
      }),
    )
    setSaving(true)
    try {
      onSaved?.((await saveRecord(object.apiName, record ?? null, payload, as)) as RecordData)
    } catch (error) {
      const problem = problemOf(error)
      if (problem.fieldErrors) setServerErrors(problem.fieldErrors)
      if (!problem.fieldErrors || problem.fieldErrors._record || !(error instanceof ApiProblem)) setFailure(error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FieldSessionProvider value={as}>
      <form onSubmit={submit} noValidate className="@container space-y-7">
        {layout.sections.map((section) => {
          const items = section.items.filter((item) => isVisible(item, scope))
          if (items.length === 0) return null
          return (
            <fieldset key={section.id} className="space-y-4">
              <legend className="font-heading font-semibold"><Ink kind="schema" from={`layout.sections[${section.id}].title`}>{section.title}</Ink></legend>
              <div className="grid gap-x-4 gap-y-4 @md:grid-cols-2">
                {items.map((item) => {
                  const field = fields.get(item.field)
                  if (!field) return null
                  const { Input } = rendererFor(field)
                  const id = `${formId}-${field.apiName}`
                  const required = isRequired(field, item, scope)
                  const conditional = !field.required && required
                  const error = serverErrors[field.apiName] ?? (!skipBrowserChecks && (submitted || touched.has(field.apiName)) ? browserErrors[field.apiName] : undefined)
                  const describedBy = error ? `${id}-error` : field.helpText ? `${id}-help` : undefined
                  return (
                    <FieldRow key={field.apiName} data-invalid={Boolean(error)} orientation={field.type === "boolean" ? "horizontal" : "vertical"}
                      className={cn("content-start gap-1.5", item.span === 2 && "@md:col-span-2", item.visibleWhen !== undefined && "animate-in duration-200 fade-in slide-in-from-top-1")}
                      onBlur={(event) => leave(field.apiName, event)}>
                      <FieldLabel htmlFor={id}>
                        <Ink kind="schema" from={`object.fields[${field.apiName}].label`}>{field.label}</Ink>
                        {required && field.type !== "boolean" && <Ink kind={conditional ? "rule" : "schema"} from={conditional ? `layout › ${field.apiName}.requiredWhen` : `object.fields[${field.apiName}].required`} className="font-normal text-muted-foreground">required</Ink>}
                      </FieldLabel>
                      <Input field={field} value={values[field.apiName] ?? null} scope={scope} id={id} invalid={Boolean(error)} disabled={saving || readOnlyFields.includes(field.apiName) || Boolean(item.readOnly)} onChange={(value) => change(field.apiName, value)} {...(describedBy ? { describedBy } : {})} />
                      {field.helpText && !error && <FieldDescription id={`${id}-help`}>{field.helpText}</FieldDescription>}
                      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
                    </FieldRow>
                  )
                })}
              </div>
            </fieldset>
          )
        })}

        {serverErrors._record && <FieldError>{serverErrors._record}</FieldError>}
        {failure !== null && <ProblemNote error={failure} />}
        <div className="flex gap-2">
          <Button type="submit" disabled={saving || (Boolean(record) && Object.keys(edited).length === 0)}>{previewOnly ? "Try the checks" : saving ? "Saving…" : record ? "Save changes" : `Create ${object.label.toLowerCase()}`}</Button>
          {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
        </div>
      </form>
    </FieldSessionProvider>
  )
}
// #endregion
