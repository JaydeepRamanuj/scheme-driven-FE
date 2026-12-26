import type { Field, RawValue } from "@overprint/contract"

export interface FormatContext {
  locale: string
  /** Finds the display name of a referenced record. */
  nameOf: (object: string, id: string) => string | null
}

// #region format-value
/** Turns a stored value into the text people read. The only place this happens. */
export function formatValue(field: Field, value: RawValue, { locale, nameOf }: FormatContext): string | null {
  if (value === null || value === "") return null
  switch (field.type) {
    case "currency":
      return new Intl.NumberFormat(locale, { style: "currency", currency: field.currency, maximumFractionDigits: 0 }).format(Number(value))
    case "number":
    case "formula": {
      if (typeof value !== "number") return String(value)
      const text = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)
      if (!field.unit) return text
      return field.unit === "%" ? `${text}%` : `${text} ${field.unit}`
    }
    case "boolean":
      return value ? "Yes" : "No"
    case "date":
      return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`))
    case "select":
      return field.options.find((option) => option.value === value)?.label ?? String(value)
    case "reference":
      return nameOf(field.to, String(value)) ?? "Deleted record"
    default:
      return String(value)
  }
}
// #endregion
