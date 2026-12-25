import { variablesIn, type Field, type MetadataResponse, type Permissions } from "@overprint/contract"
import type { Session } from "../platform/session.ts"
import type { AccessLevel, Role } from "../seed/types.ts"
import type { PublishedVersion } from "./registry.ts"

const RANK: Record<AccessLevel, number> = { none: 0, read: 1, write: 2, full: 3 }

const levelFor = (role: Role, object: string) => RANK[role.objects[object] ?? role.objects["*"]]

export const canReadObject = (role: Role, object: string) => levelFor(role, object) >= RANK.read

/** The server acting for itself, for example when loading seed data. No request can claim this role. */
export const SYSTEM_ROLE: Role = { id: "system", label: "System", description: "", customise: true, objects: { "*": "full" } }

export const canReadField = (role: Role, field: Field) => role === SYSTEM_ROLE || (field.access?.read?.includes(role.id) ?? true)

export const canWriteField = (role: Role, field: Field) =>
  field.type !== "formula" && canReadField(role, field) && (role === SYSTEM_ROLE || (field.access?.write?.includes(role.id) ?? true))

export const permissionsFor = (role: Role, object: string): Permissions => ({
  create: levelFor(role, object) >= RANK.write,
  edit: levelFor(role, object) >= RANK.write,
  delete: levelFor(role, object) >= RANK.full,
  customise: role.customise,
})

// #region metadata-for
/**
 * Cuts a published bundle down to what this role may know about.
 *
 * A field you can't read is removed everywhere it is mentioned: the field list,
 * the form, list columns, filters, and rules that would reveal it. The client
 * can't leak a field it was never told exists.
 */
export function metadataFor(session: Session, published: PublishedVersion): MetadataResponse {
  const { object, layout, views } = published.bundle
  const fields = object.fields.filter((field) => canReadField(session.role, field))
  const known = new Set(fields.map((field) => field.apiName))
  const allKnown = (names: string[]) => names.every((name) => known.has(name))

  return {
    version: published.version,
    permissions: permissionsFor(session.role, object.apiName),
    readOnlyFields: fields.filter((field) => !canWriteField(session.role, field)).map((field) => field.apiName),
    object: {
      ...object,
      // Who else may read a field is not this caller's business either.
      fields: fields.map(({ access: _access, ...field }) => field as Field),
      validationRules: object.validationRules.filter((rule) => allKnown(variablesIn(rule.invalidWhen))),
    },
    layout: {
      sections: layout.sections
        .map((section) => ({ ...section, items: section.items.filter((item) => known.has(item.field)) }))
        .filter((section) => section.items.length > 0),
    },
    views: views
      .filter((view) => allKnown([...variablesIn(view.filter), ...(view.sort ? [view.sort.field] : []), ...(view.groupBy ? [view.groupBy] : [])]))
      .map((view) => ({ ...view, columns: view.columns.filter((column) => known.has(column)) }))
      .filter((view) => view.columns.length > 0),
  }
}
// #endregion
