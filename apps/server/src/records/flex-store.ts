import type { Field, RawValue } from "@overprint/contract"

// #region flex-row
/**
 * One table for every object of every tenant.
 *
 * The row knows nothing about shipments or patients. Slot 3 may be a status in
 * one object and a phone number in another. Only metadata can tell them apart.
 */
export interface FlexRow {
  org: string
  object: string
  id: string
  revision: number
  updatedAt: string
  slots: (string | null)[]
}
// #endregion

// #region canonical
/** Every value is stored as text in one agreed format, whatever its type. */
export function toCanonical(value: RawValue): string | null {
  if (value === null || value === "") return null
  if (typeof value === "boolean") return value ? "1" : "0"
  return String(value)
}

/** Metadata supplies the type on the way back out. */
export function fromCanonical(field: Field, stored: string | null | undefined): RawValue {
  if (field.type === "boolean") return stored === "1"
  if (stored === null || stored === undefined) return null
  if (field.type === "number" || field.type === "currency") return Number(stored)
  return stored
}
// #endregion

export class FlexStore {
  #rows = new Map<string, FlexRow>()
  #nextId = 1000

  #key = (org: string, object: string, id: string) => `${org}/${object}/${id}`

  newId = (object: string) => `${object.slice(0, 3).toLowerCase()}_${(this.#nextId++).toString(36)}`

  get(org: string, object: string, id: string) {
    return this.#rows.get(this.#key(org, object, id))
  }

  scan(org: string, object: string): FlexRow[] {
    return [...this.#rows.values()].filter((row) => row.org === org && row.object === object)
  }

  put(row: FlexRow) {
    this.#rows.set(this.#key(row.org, row.object, row.id), row)
  }

  delete(org: string, object: string, id: string) {
    this.#rows.delete(this.#key(org, object, id))
  }
}
