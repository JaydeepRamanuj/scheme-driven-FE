import { optionsFor, validateRecord, variablesIn, type Change, type Field, type ObjectBundle, type RawValues } from "@overprint/contract"
import type { MetadataRegistry } from "./registry.ts"

export interface ChangeContext {
  org: string
  registry: MetadataRegistry
  /** Counts live records matching a test, so warnings can say how many are affected. */
  count: (test: (values: RawValues) => boolean) => number
}

const isEmpty = (value: unknown) => value === null || value === undefined || value === ""
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const records = (n: number) => `${n} existing ${n === 1 ? "record" : "records"}`

// #region compare-bundles
/**
 * Reviews a draft against the live version, the way CI reviews a pull request.
 *
 *   safe     nobody notices except in the way you intended
 *   warning  allowed, but someone should read this first
 *   blocked  would corrupt data or produce a screen that can't work
 */
export function compareBundles(live: ObjectBundle | null, draft: ObjectBundle, context: ChangeContext): Change[] {
  const changes: Change[] = [...findBrokenReferences(draft, context)]
  if (!live) return [...changes, { severity: "safe", title: `${draft.object.label} is new`, detail: `Adds ${draft.object.fields.length} fields, a form and ${draft.views.length} list view.` }]

  const before = new Map(live.object.fields.map((field) => [field.apiName, field]))
  const after = new Map(draft.object.fields.map((field) => [field.apiName, field]))
  const slots = context.registry.entry(context.org, draft.object.apiName)?.slots

  for (const field of draft.object.fields) {
    const previous = before.get(field.apiName)
    if (previous) {
      changes.push(...compareField(previous, field, context))
      continue
    }
    const stored = slots?.get(field.apiName)
    if (stored && stored.type !== field.type) {
      changes.push({
        severity: "blocked", field: field.apiName, title: `"${field.apiName}" was used before as ${stored.type}`,
        detail: "Old values of that type are still stored under this name. Pick a different API name.",
      })
    } else if (field.required && field.type !== "formula") {
      const n = context.count(() => true)
      changes.push({
        severity: n > 0 ? "warning" : "safe", field: field.apiName, title: `New required field: ${field.label}`,
        detail: n > 0 ? `${records(n)} will have no value. They stay readable, but the next edit must fill it in.` : "There are no records yet.",
      })
    } else {
      changes.push({ severity: "safe", field: field.apiName, title: `New field: ${field.label}`, detail: "Optional, so existing records and older clients are unaffected." })
    }
  }

  for (const [name, field] of before) {
    if (after.has(name)) continue
    const n = context.count((values) => !isEmpty(values[name]) && values[name] !== false)
    changes.push({
      severity: n > 0 ? "warning" : "safe", field: name, title: `${field.label} is removed`,
      detail: n > 0 ? `${records(n)} have a value. It is kept in storage and returns if you add the field back.` : "No record uses it.",
    })
  }

  if (!same(live.object.validationRules, draft.object.validationRules)) {
    const n = context.count((values) => Object.keys(validateRecord(draft.object, draft.layout, values)).length > 0)
    changes.push({ severity: n > 0 ? "warning" : "safe", title: "Validation rules changed", detail: n > 0 ? `${records(n)} break the new rules and can't be saved until fixed.` : "Every existing record passes." })
  }
  if (!same(live.layout, draft.layout)) changes.push({ severity: "safe", title: "Form layout changed", detail: "Affects how the record page and form are arranged." })
  if (!same(live.views, draft.views)) changes.push({ severity: "safe", title: "List views changed", detail: "Affects which columns, filters and order people see." })
  if (live.object.label !== draft.object.label || live.object.labelPlural !== draft.object.labelPlural) {
    changes.push({ severity: "safe", title: `Renamed to ${draft.object.labelPlural}`, detail: "Labels are only for people. The API name stays the same." })
  }
  return changes
}
// #endregion

// #region compare-field
function compareField(before: Field, after: Field, context: ChangeContext): Change[] {
  const field = after.apiName
  if (before.type !== after.type) {
    return [{
      severity: "blocked", field, title: `${after.label} can't change from ${before.type} to ${after.type}`,
      detail: "Stored values were written as the old type. Add a new field, copy the values over, then remove this one.",
    }]
  }

  const changes: Change[] = []
  if (before.label !== after.label) changes.push({ severity: "safe", field, title: `${before.label} is now labelled ${after.label}`, detail: "The API name is unchanged, so nothing that reads this field breaks." })
  if (!before.required && after.required) {
    const n = context.count((values) => isEmpty(values[field]))
    changes.push({ severity: n > 0 ? "warning" : "safe", field, title: `${after.label} becomes required`, detail: n > 0 ? `${records(n)} have no value and must be completed at the next edit.` : "Every record already has a value." })
  }
  if (before.required && !after.required) changes.push({ severity: "safe", field, title: `${after.label} becomes optional`, detail: "Loosening a rule can't break existing records." })

  if (before.type === "select" && after.type === "select" && !same(before.options, after.options)) {
    const kept = new Set(after.options.map((option) => option.value))
    for (const option of before.options.filter((candidate) => !kept.has(candidate.value))) {
      const n = context.count((values) => values[field] === option.value)
      changes.push({
        severity: n > 0 ? "warning" : "safe", field, title: `${after.label} loses the option ${option.label}`,
        detail: n > 0 ? `${records(n)} use it. They keep the old value until someone edits them.` : "No record uses it.",
      })
    }
    const existing = new Set(before.options.map((option) => option.value))
    const added = after.options.filter((option) => !existing.has(option.value))
    if (added.length > 0) changes.push({ severity: "safe", field, title: `${after.label} gains ${added.map((option) => option.label).join(", ")}`, detail: "New options don't affect records already saved." })
  }

  if (!same(before.access, after.access)) {
    changes.push({ severity: "warning", field, title: `Who can use ${after.label} changes`, detail: "People may gain or lose sight of this field as soon as you publish." })
  }
  return changes
}
// #endregion

/** Mistakes that would only show up as a broken screen: catch them before publishing. */
function findBrokenReferences(draft: ObjectBundle, context: ChangeContext): Change[] {
  const fields = new Map(draft.object.fields.map((field) => [field.apiName, field]))
  const blocked = (title: string, detail: string, field?: string): Change => ({ severity: "blocked", title, detail, ...(field ? { field } : {}) })
  const missing = (names: string[]) => [...new Set(names)].filter((name) => !fields.has(name))
  const changes: Change[] = []

  if (fields.size !== draft.object.fields.length) changes.push(blocked("Two fields share an API name", "API names identify fields, so each one must be unique."))
  const nameField = fields.get(draft.object.nameField)
  if (!nameField) changes.push(blocked("The name field is missing", `"${draft.object.nameField}" titles every record, so it can't be removed.`))
  else if (nameField.type !== "text") changes.push(blocked("The name field must be text", "It is used as the record's title everywhere."))

  for (const field of draft.object.fields) {
    if (field.type === "reference" && field.to !== draft.object.apiName && !context.registry.live(context.org, field.to)) {
      changes.push(blocked(`${field.label} points to nothing`, `There is no object called "${field.to}".`, field.apiName))
    }
    if (field.type === "select" && new Set(field.options.map((option) => option.value)).size !== field.options.length) {
      changes.push(blocked(`${field.label} has duplicate options`, "Each option needs its own value.", field.apiName))
    }
    if (field.type === "select" && field.dependsOn && missing([field.dependsOn.field]).length > 0) {
      changes.push(blocked(`${field.label} depends on a missing field`, `"${field.dependsOn.field}" doesn't exist, so no options could be offered.`, field.apiName))
    }
    if (field.type === "select" && !field.dependsOn && optionsFor(field, {}).length === 0) {
      changes.push(blocked(`${field.label} has no options`, "Add at least one.", field.apiName))
    }
    if (field.type === "formula") {
      const gone = missing(variablesIn(field.expression))
      if (gone.length > 0) changes.push(blocked(`${field.label} uses a missing field`, `The formula reads "${gone.join(", ")}".`, field.apiName))
      const restricted = variablesIn(field.expression).filter((name) => fields.get(name)?.access?.read && !field.access?.read)
      if (restricted.length > 0) {
        changes.push({ severity: "warning", field: field.apiName, title: `${field.label} may reveal a restricted field`, detail: `It is calculated from "${restricted.join(", ")}", which only some roles may read.` })
      }
    }
  }

  for (const item of draft.layout.sections.flatMap((section) => section.items)) {
    const gone = missing([item.field, ...variablesIn(item.visibleWhen), ...variablesIn(item.requiredWhen)])
    if (gone.length > 0) changes.push(blocked(`${fields.get(item.field)?.label ?? "The form"} relies on a missing field`, `Its place on the form or its rule uses "${gone.join(", ")}", which isn't defined.`, fields.has(item.field) ? item.field : undefined))
  }
  for (const view of draft.views) {
    const gone = missing([...view.columns, ...variablesIn(view.filter), ...(view.sort ? [view.sort.field] : []), ...(view.groupBy ? [view.groupBy] : [])])
    if (gone.length > 0) changes.push(blocked(`List view "${view.label}" mentions a missing field`, `"${gone.join(", ")}" isn't defined.`))
    if (view.type === "board" && fields.get(view.groupBy ?? "")?.type !== "select") changes.push(blocked(`Board "${view.label}" can't be drawn`, "A board needs a select field to group by."))
  }
  for (const rule of draft.object.validationRules) {
    const gone = missing(variablesIn(rule.invalidWhen))
    if (gone.length > 0) changes.push(blocked("A validation rule uses a missing field", `"${gone.join(", ")}" isn't defined.`))
  }
  return changes
}
