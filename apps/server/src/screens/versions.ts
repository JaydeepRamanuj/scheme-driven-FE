import type { ClientVersion, ScreenResponse, SectionData, SectionEnvelope } from "@overprint/contract"

/**
 * Each breaking change to the screen format is one small module that knows how
 * to undo itself. The rest of the server only ever writes the newest format.
 */
interface VersionChange {
  /** The version that introduced the change. Older clients need it undone. */
  introducedIn: ClientVersion
  summary: string
  undo: (section: SectionEnvelope) => SectionEnvelope | null
}

// #region version-changes
export const VERSION_CHANGES: VersionChange[] = [
  {
    introducedIn: "2026-10-01",
    summary: "Added the capacity section. Older clients get its fallback.",
    undo: (section) => (section.type === "capacity" ? (section.fallback ?? null) : section),
  },
  {
    introducedIn: "2026-06-01",
    summary: "statRow items changed from { title, number } to { label, value, display, tone }.",
    undo: (section) => {
      if (section.type !== "statRow") return section
      const { title, items } = section.data as SectionData<"statRow">
      return { ...section, data: { title, items: items.map((item) => ({ id: item.id, title: item.label, number: item.value })) } }
    },
  },
]
// #endregion

// #region walk-back
/** Starts from today's format and walks back in time until the client's version is reached. */
export function toClientVersion(screen: ScreenResponse, client: ClientVersion): ScreenResponse {
  const newerThanClient = VERSION_CHANGES.filter((change) => change.introducedIn > client).sort((a, b) => (a.introducedIn < b.introducedIn ? 1 : -1))
  const trace = [...screen.meta.trace]

  const sections = screen.sections.flatMap((original) => {
    let section: SectionEnvelope | null = original
    for (const change of newerThanClient) {
      if (!section) break
      const next = change.undo(section)
      if (next !== section) trace.push({ section: original.id, status: "replaced", ms: 0, note: `Undid ${change.introducedIn}: ${change.summary}` })
      // Layouts place sections by id, so a replacement keeps the id it replaces.
      section = next && { ...next, id: original.id }
    }
    return section ?? []
  })

  return { ...screen, version: client, sections, meta: { ...screen.meta, trace } }
}
// #endregion
