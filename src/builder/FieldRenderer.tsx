import type { FieldType } from "../types";

interface FieldRendererProps {
  value: unknown;
  type: FieldType;
}

// ─── Per-type renderers ───────────────────────────────────────────────────────

const renderers: Record<FieldType, (value: unknown) => React.ReactNode> = {
  text: (value) => (
    <span className="text-slate-200">{String(value ?? "—")}</span>
  ),

  number: (value) => (
    <span className="font-mono text-sky-300">
      {value !== null && value !== undefined
        ? Number(value).toLocaleString("en-IN")
        : "—"}
    </span>
  ),

  boolean: (value) =>
    value ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
        ✓ Yes
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-500/20 text-rose-400 border border-rose-500/30">
        ✗ No
      </span>
    ),

  date: (value) => {
    if (!value) return <span className="text-slate-500">—</span>;
    try {
      const formatted = new Date(String(value)).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      return <span className="text-violet-300">{formatted}</span>;
    } catch {
      return <span>{String(value)}</span>;
    }
  },
};

export default function FieldRenderer({ value, type }: FieldRendererProps) {
  const renderer = renderers[type] ?? renderers.text;
  return <>{renderer(value)}</>;
}
