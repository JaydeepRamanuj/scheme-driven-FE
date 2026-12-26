import { evaluate, passes, todayIso, type Scope } from "./expression.ts"
import type { Field, FieldOf, Layout, LayoutItem, ObjectDefinition, Option } from "./metadata.ts"

/**
 * What the rules mean for one record. The form calls these on every keystroke
 * and the API calls them on every save.
 */

export type RawValue = string | number | boolean | null
export type RawValues = Record<string, RawValue>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const isEmpty = (value: unknown) => value === null || value === undefined || value === ""

/** Fills in formula fields so rules can refer to them like any other field. */
export function withFormulas(object: ObjectDefinition, values: RawValues): RawValues {
  const scope: RawValues = { ...values }
  for (const field of object.fields) {
    if (field.type === "formula") scope[field.apiName] = (evaluate(field.expression, scope) ?? null) as RawValue
  }
  return scope
}

/** Dependent picklists: which options make sense given the rest of the record. */
export function optionsFor(field: FieldOf<"select">, scope: Scope): Option[] {
  if (!field.dependsOn) return field.options
  const allowed = field.dependsOn.allow[String(scope[field.dependsOn.field] ?? "")]
  return allowed ? field.options.filter((option) => allowed.includes(option.value)) : []
}

export const isVisible = (item: LayoutItem, scope: Scope) => passes(item.visibleWhen, scope)

/** "Required" has two sources: the data model (always) and the layout (sometimes). */
export const isRequired = (field: Field, item: LayoutItem | undefined, scope: Scope) =>
  Boolean(field.required) || passes(item?.requiredWhen, scope, false)

// #region check-field
/** Checks one value against its definition. Returns a message, or null when it is fine. */
export function checkField(field: Field, value: unknown, scope: Scope): string | null {
  if (isEmpty(value)) return null
  switch (field.type) {
    case "text":
    case "longText":
      if (typeof value !== "string") return `${field.label} must be text`
      return field.maxLength && value.length > field.maxLength ? `Keep ${field.label} under ${field.maxLength} characters` : null
    case "email":
      return typeof value === "string" && EMAIL.test(value) ? null : "Enter an email like name@example.com"
    case "number":
    case "currency":
      if (typeof value !== "number" || !Number.isFinite(value)) return `${field.label} must be a number`
      if (field.min !== undefined && value < field.min) return `${field.label} can't be less than ${field.min}`
      if (field.max !== undefined && value > field.max) return `${field.label} can't be more than ${field.max}`
      return null
    case "boolean":
      return typeof value === "boolean" ? null : `${field.label} must be yes or no`
    case "date":
      return typeof value === "string" && DATE.test(value) && !Number.isNaN(Date.parse(value)) ? null : "Enter a valid date"
    case "select":
      return optionsFor(field, scope).some((option) => option.value === value) ? null : `Choose one of the listed options for ${field.label}`
    case "reference":
      return typeof value === "string" ? null : `Choose a record for ${field.label}`
    case "formula":
      return null
  }
}
// #endregion

// #region validate-record
/**
 * Validates a whole record and returns messages keyed by field.
 *
 * Hidden fields are skipped: you can't ask someone to fix a field they
 * can't see. Run on the client for speed and on the server for safety.
 */
export function validateRecord(object: ObjectDefinition, layout: Layout, values: RawValues): Record<string, string> {
  const errors: Record<string, string> = {}
  const scope = withFormulas(object, values)
  const items = new Map(layout.sections.flatMap((section) => section.items).map((item) => [item.field, item]))

  for (const field of object.fields) {
    const item = items.get(field.apiName)
    if (item && !isVisible(item, scope)) continue
    const value = scope[field.apiName]
    if (isEmpty(value)) {
      if (field.type !== "formula" && isRequired(field, item, scope)) errors[field.apiName] = `${field.label} is required`
      continue
    }
    const problem = checkField(field, value, scope)
    if (problem) errors[field.apiName] = problem
  }

  for (const rule of object.validationRules) {
    const target = rule.field ?? "_record"
    if (!errors[target] && evaluate(rule.invalidWhen, scope)) errors[target] = rule.message
  }
  return errors
}
// #endregion

/** A sensible empty record for a "new" form. */
export function defaultsFor(object: ObjectDefinition): RawValues {
  return Object.fromEntries(
    object.fields
      .filter((field) => field.type !== "formula")
      .map((field) => {
        if (field.type === "boolean") return [field.apiName, false]
        if (field.type === "select" && field.required && !field.dependsOn) return [field.apiName, field.options[0]?.value ?? null]
        if (field.type === "date" && field.required) return [field.apiName, todayIso()]
        return [field.apiName, null]
      }),
  )
}
