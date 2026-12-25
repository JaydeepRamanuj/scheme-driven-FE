import { FIELD_TYPES, type Expression, type Field, type FieldType, type LayoutItem, type ObjectBundle } from "@overprint/contract"

/** Every edit takes a bundle and returns a new one. No React in here, so it is easy to test. */

export const TYPE_LABELS: Record<FieldType, string> = {
  text: "Text", longText: "Long text", email: "Email", number: "Number", currency: "Money", boolean: "Yes or no", date: "Date", select: "Choice", reference: "Link to a record", formula: "Formula",
}
export const ADDABLE_TYPES = FIELD_TYPES

export function toApiName(label: string, taken: string[]): string {
  const words = label.normalize("NFD").replace(/[^a-zA-Z0-9 ]/g, "").trim().split(/\s+/).filter(Boolean)
  const camel = words.map((word, i) => (i === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())).join("").replace(/^\d+/, "")
  const base = camel.slice(0, 36) || "field"
  if (!taken.includes(base)) return base
  for (let n = 2; ; n++) if (!taken.includes(`${base}${n}`)) return `${base}${n}`
}

const names = (bundle: ObjectBundle) => bundle.object.fields.map((field) => field.apiName)

function blankField(type: FieldType, bundle: ObjectBundle, objects: string[]): Field {
  const label = `New ${TYPE_LABELS[type].toLowerCase()}`
  const base = { apiName: toApiName(label, names(bundle)), label }
  switch (type) {
    case "select": return { ...base, type, options: [{ value: "first", label: "First option", tone: "neutral" }] }
    case "currency": return { ...base, type, currency: "EUR" }
    case "reference": return { ...base, type, to: objects[0] ?? bundle.object.apiName }
    case "formula": return { ...base, type, returns: "number", expression: { op: "add", args: [0, 0] } }
    default: return { ...base, type }
  }
}

const mapItems = (bundle: ObjectBundle, change: (item: LayoutItem) => LayoutItem | null): ObjectBundle["layout"] => ({
  sections: bundle.layout.sections.map((section) => ({ ...section, items: section.items.flatMap((item) => change(item) ?? []) })),
})

// #region add-remove
/** A new field also gets a place on the form. A field nobody can reach isn't finished. */
export function addField(bundle: ObjectBundle, type: FieldType, objects: string[]): { bundle: ObjectBundle; apiName: string } {
  const field = blankField(type, bundle, objects)
  const last = bundle.layout.sections.length - 1
  return {
    apiName: field.apiName,
    bundle: {
      ...bundle,
      object: { ...bundle.object, fields: [...bundle.object.fields, field] },
      layout: { sections: bundle.layout.sections.map((section, i) => (i === last ? { ...section, items: [...section.items, { field: field.apiName, span: 1 }] } : section)) },
    },
  }
}

/** Removes the field everywhere it is placed. Rules that mention it are left for the server's check to report. */
export function removeField(bundle: ObjectBundle, apiName: string): ObjectBundle {
  return {
    object: { ...bundle.object, fields: bundle.object.fields.filter((field) => field.apiName !== apiName) },
    layout: mapItems(bundle, (item) => (item.field === apiName ? null : item)),
    views: bundle.views.map((view) => ({ ...view, columns: view.columns.filter((column) => column !== apiName) })),
  }
}
// #endregion

export function updateField(bundle: ObjectBundle, apiName: string, change: (field: Field) => Field): ObjectBundle {
  return { ...bundle, object: { ...bundle.object, fields: bundle.object.fields.map((field) => (field.apiName === apiName ? change(field) : field)) } }
}

/** Only for fields that were never published. After that the name is permanent. */
export function renameField(bundle: ObjectBundle, from: string, to: string): ObjectBundle {
  const swap = (name: string) => (name === from ? to : name)
  return {
    object: { ...bundle.object, fields: bundle.object.fields.map((field) => (field.apiName === from ? { ...field, apiName: to } : field)) },
    layout: mapItems(bundle, (item) => ({ ...item, field: swap(item.field) })),
    views: bundle.views.map((view) => ({ ...view, columns: view.columns.map(swap) })),
  }
}

export const itemFor = (bundle: ObjectBundle, apiName: string) => bundle.layout.sections.flatMap((section) => section.items).find((item) => item.field === apiName)
export const sectionOf = (bundle: ObjectBundle, apiName: string) => bundle.layout.sections.find((section) => section.items.some((item) => item.field === apiName))

export const updateItem = (bundle: ObjectBundle, apiName: string, change: (item: LayoutItem) => LayoutItem): ObjectBundle => ({
  ...bundle,
  layout: mapItems(bundle, (item) => (item.field === apiName ? change(item) : item)),
})

/** Moves a field one step on the form, into the neighbouring section when it is at an edge. */
export function moveField(bundle: ObjectBundle, apiName: string, step: -1 | 1): ObjectBundle {
  const sections = bundle.layout.sections.map((section) => ({ ...section, items: [...section.items] }))
  const at = sections.findIndex((section) => section.items.some((item) => item.field === apiName))
  const section = sections[at]
  if (!section) return bundle
  const index = section.items.findIndex((item) => item.field === apiName)
  const [item] = section.items.splice(index, 1)
  const inside = index + step >= 0 && index + step <= section.items.length
  const neighbour = sections[at + step]
  if (!inside && !neighbour) return bundle
  if (inside) section.items.splice(index + step, 0, item!)
  else if (step === 1) neighbour!.items.unshift(item!)
  else neighbour!.items.push(item!)
  return { ...bundle, layout: { sections } }
}

export function toggleColumn(bundle: ObjectBundle, viewId: string, apiName: string): ObjectBundle {
  return {
    ...bundle,
    views: bundle.views.map((view) => {
      if (view.id !== viewId) return view
      if (!view.columns.includes(apiName)) return { ...view, columns: [...view.columns, apiName] }
      return view.columns.length > 1 ? { ...view, columns: view.columns.filter((column) => column !== apiName) } : view
    }),
  }
}

/** The condition builder covers `field is value`. Anything richer is shown as a sentence and kept as it is. */
export type SimpleRule = { field: string; op: "eq" | "neq"; value: string | boolean }

export function readSimpleRule(rule: Expression | undefined): SimpleRule | "complex" | null {
  if (rule === undefined) return null
  if (rule && typeof rule === "object" && "op" in rule && (rule.op === "eq" || rule.op === "neq")) {
    const [left, right] = rule.args
    if (left && typeof left === "object" && "var" in left && (typeof right === "string" || typeof right === "boolean")) return { field: left.var, op: rule.op, value: right }
  }
  return "complex"
}
export const writeSimpleRule = ({ field, op, value }: SimpleRule): Expression => ({ op, args: [{ var: field }, value] })
