import type { Action, Expression, Tone } from "@overprint/contract"

/** Where the numbers and rows of a section come from. A screen definition is data as well. */
export type SectionSource =
  | { kind: "banner"; eyebrow?: string; title: string; body: string; tone?: Tone; buttons?: { label: string; action: Action; emphasis?: "primary" | "secondary" }[] }
  | { kind: "counts"; title?: string; items: { id: string; label: string; object: string; filter: Expression; tone?: Tone; hint?: string; view?: string; sum?: string }[] }
  | { kind: "recordList"; title: string; object: string; view: string; columns: string[]; limit?: number; emptyText: string }
  | { kind: "breakdown"; title: string; object: string; groupBy: string; unit: string }
  | { kind: "capacity"; title: string; object: string; used: string; total: string; unit: string; limit?: number }
  | { kind: "activity"; title: string; limit?: number; emptyText: string }
  | { kind: "shortcuts"; title: string; items: { id: string; label: string; description: string; icon: string; action: Action }[] }

export interface Arrangement {
  main: string[]
  side: string[]
}

export interface ScreenDefinition {
  id: string
  title: string
  subtitle?: string
  sections: { id: string; source: SectionSource; /** Absent means everyone. */ roles?: string[] }[]
  layouts: { wide: Arrangement; compact: Arrangement }
  /** Swap the arrangement or a section's look for part of the audience. */
  experiment?: { id: string; variants: { name: string; weight: number; wide?: Arrangement; compact?: Arrangement; statVariant?: "tiles" | "strip" }[] }
}
