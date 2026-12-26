import { sectionDataSchemas, type ClientVersion, type SectionType } from "@overprint/contract"
import type { ReactNode } from "react"
import type { z } from "zod"
import { Activity, Banner, Breakdown, Capacity, LegacyStatRow, legacyStatRowSchema, RecordList, Shortcuts, StatRow } from "./sections.tsx"

/** A component together with the shape of data it can draw. */
export interface SectionRenderer {
  schema: z.ZodType
  Component: (props: { id: string; data: never }) => ReactNode
}
export type SectionRegistry = Partial<Record<string, SectionRenderer>>

const entry = <T extends SectionType>(type: T, Component: (props: { id: string; data: z.infer<(typeof sectionDataSchemas)[T]> }) => ReactNode): SectionRenderer => ({
  schema: sectionDataSchemas[type],
  Component: Component as SectionRenderer["Component"],
})

// #region section-registry
/** Section type in, component out. This is what "the client" is, as far as the server cares. */
const current: Record<SectionType, SectionRenderer> = {
  banner: entry("banner", Banner),
  statRow: entry("statRow", StatRow),
  recordList: entry("recordList", RecordList),
  shortcuts: entry("shortcuts", Shortcuts),
  breakdown: entry("breakdown", Breakdown),
  activity: entry("activity", Activity),
  capacity: entry("capacity", Capacity),
}

/**
 * What the app contained at each release. Older builds never heard of
 * `capacity`, and the first one only knows the original statRow format.
 */
const { capacity: _addedLater, ...june } = current
const registries: Record<ClientVersion, SectionRegistry> = {
  "2026-10-01": current,
  "2026-06-01": june,
  "2026-03-01": { ...june, statRow: { schema: legacyStatRowSchema, Component: LegacyStatRow as SectionRenderer["Component"] } },
}
// #endregion

export const registryFor = (version: ClientVersion): SectionRegistry => registries[version]
