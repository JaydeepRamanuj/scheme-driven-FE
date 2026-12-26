import type { Change, Field, FieldType, ObjectBundle } from "@overprint/contract"

export interface PublishedVersion {
  version: number
  at: string
  role: string
  note: string
  bundle: ObjectBundle
  changes: Change[]
}

/** Where a field lives. Never changes once assigned, even after the field is removed. */
export interface SlotAssignment {
  slot: number
  type: FieldType
  label: string
}

interface ObjectEntry {
  versions: PublishedVersion[]
  draft: ObjectBundle | null
  slots: Map<string, SlotAssignment>
}

/** Holds every definition for every tenant: the server's source of truth about shape. */
export class MetadataRegistry {
  #entries = new Map<string, ObjectEntry>()

  #key = (org: string, object: string) => `${org}/${object}`

  entry(org: string, object: string) {
    return this.#entries.get(this.#key(org, object))
  }

  live(org: string, object: string): PublishedVersion | undefined {
    return this.entry(org, object)?.versions.at(-1)
  }

  list(org: string): PublishedVersion[] {
    return [...this.#entries]
      .filter(([key]) => key.startsWith(`${org}/`))
      .flatMap(([, entry]) => entry.versions.at(-1) ?? [])
  }

  setDraft(org: string, object: string, draft: ObjectBundle | null) {
    const entry = this.entry(org, object)
    if (entry) entry.draft = draft
  }

  // #region publish
  /**
   * Publishing never edits anything. It appends a version, and the newest
   * version is the live one. No table is altered: a new field just gets the
   * next free slot.
   */
  publish(org: string, bundle: ObjectBundle, details: { role: string; note: string; changes: Change[] }): PublishedVersion {
    const key = this.#key(org, bundle.object.apiName)
    const entry = this.#entries.get(key) ?? { versions: [], draft: null, slots: new Map<string, SlotAssignment>() }

    for (const field of bundle.object.fields) this.#assignSlot(entry, field)

    const published: PublishedVersion = {
      ...details,
      version: entry.versions.length + 1,
      at: new Date().toISOString(),
      bundle: structuredClone(bundle),
    }
    entry.versions.push(published)
    entry.draft = null
    this.#entries.set(key, entry)
    return published
  }

  #assignSlot(entry: ObjectEntry, field: Field) {
    if (field.type === "formula") return // computed on read, so it needs no storage
    const existing = entry.slots.get(field.apiName)
    if (existing) existing.label = field.label
    else entry.slots.set(field.apiName, { slot: entry.slots.size, type: field.type, label: field.label })
  }
  // #endregion
}
