import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

/** Lessons always show the same people, whatever the reader picked in the product. */
export const KESTREL = { tenant: "kestrel", role: "operations", clientVersion: "2026-10-01" } as const
export const MARIGOLD = { tenant: "marigold", role: "manager", clientVersion: "2026-10-01" } as const

export function Choice<T extends string>({ value, onChange, options, label }: { value: T; onChange: (value: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <ToggleGroup type="single" variant="outline" size="sm" aria-label={label} value={value} onValueChange={(next) => next && onChange(next as T)} className="flex-wrap">
      {options.map((option) => <ToggleGroupItem key={option.value} value={option.value} className="bg-card px-3">{option.label}</ToggleGroupItem>)}
    </ToggleGroup>
  )
}
