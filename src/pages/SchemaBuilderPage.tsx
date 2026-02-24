import { useState, useEffect, useRef } from "react";
import type {
  OverviewItem,
  StructureDef,
  ColumnDef,
  FieldType,
} from "../types";
import { getOverview, getStructure } from "../api/mockApi";
import { useSchema } from "../context/SchemaContext";

const FIELD_TYPES: FieldType[] = ["text", "number", "boolean", "date"];

const TYPE_COLORS: Record<FieldType, string> = {
  text: "bg-sky-500/15 text-sky-400 border-sky-500/20",
  number: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  boolean: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  date: "bg-violet-500/15 text-violet-400 border-violet-500/20",
};

// ─── Empty custom-column form state ──────────────────────────────────────────
const EMPTY_CUSTOM = { label: "", key: "", type: "text" as FieldType };

export default function SchemaBuilderPage() {
  const { setEntityColumns, resetEntityColumns, columnOverrides, hasOverride } =
    useSchema();

  const [overview, setOverview] = useState<OverviewItem[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [structure, setStructure] = useState<StructureDef | null>(null);
  const [activeColumns, setActive] = useState<ColumnDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [structLoading, setStructLoading] = useState(false);
  const [customForm, setCustomForm] = useState(EMPTY_CUSTOM);
  const [customError, setCustomError] = useState("");
  // Tracks whether the user has made a real change (vs. initial load)
  const userDidChange = useRef(false);

  // Load overview once
  useEffect(() => {
    getOverview().then((items) => {
      setOverview(items);
      setSelected(items[0]?.id ?? "");
      setLoading(false);
    });
  }, []);

  // Load structure when selection changes
  useEffect(() => {
    if (!selected) return;
    userDidChange.current = false; // reset on entity switch
    setStructLoading(true);
    setStructure(null);
    getStructure(selected).then((s) => {
      setStructure(s);
      // Use override if exists, else default columns
      setActive(
        hasOverride(selected)
          ? [...(columnOverrides[selected] ?? [])]
          : [...s.table.columns],
      );
      setStructLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  // Sync active columns to context ONLY after user makes a real change
  useEffect(() => {
    if (!selected || structLoading || !userDidChange.current) return;
    setEntityColumns(selected, activeColumns);
  }, [activeColumns, selected, structLoading, setEntityColumns]);

  // ── Column manipulation helpers ──────────────────────────────────────────
  // All mutations set userDidChange so the sync effect knows it's real
  const removeColumn = (key: string) => {
    userDidChange.current = true;
    setActive((p) => p.filter((c) => c.key !== key));
  };
  const moveUp = (i: number) => {
    if (i === 0) return;
    userDidChange.current = true;
    setActive((p) => {
      const a = [...p];
      [a[i - 1], a[i]] = [a[i], a[i - 1]];
      return a;
    });
  };
  const moveDown = (i: number) => {
    userDidChange.current = true;
    setActive((p) => {
      if (i >= p.length - 1) return p;
      const a = [...p];
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
      return a;
    });
  };
  const addFromPool = (col: ColumnDef) => {
    userDidChange.current = true;
    setActive((p) => [...p, col]);
  };

  const handleReset = () => {
    if (!structure) return;
    userDidChange.current = false;
    resetEntityColumns(selected);
    setActive([...structure.table.columns]);
  };

  const handleAddCustom = () => {
    setCustomError("");
    if (!customForm.label.trim()) {
      setCustomError("Label is required.");
      return;
    }
    if (!customForm.key.trim()) {
      setCustomError("Key is required.");
      return;
    }
    if (activeColumns.some((c) => c.key === customForm.key.trim())) {
      setCustomError(`Key "${customForm.key}" already exists.`);
      return;
    }
    addFromPool({
      key: customForm.key.trim(),
      label: customForm.label.trim(),
      type: customForm.type,
    });
    // userDidChange is set inside addFromPool above
    setCustomForm(EMPTY_CUSTOM);
  };

  const autoSlugify = (label: string) =>
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

  // Columns in the full pool that are NOT currently active
  const poolColumns =
    structure?.allAvailableColumns.filter(
      (c) => !activeColumns.some((a) => a.key === c.key),
    ) ?? [];

  if (loading) {
    return (
      <div className="p-8 animate-pulse space-y-4">
        <div className="h-8 w-48 bg-white/5 rounded-lg" />
        <div className="h-64 bg-white/5 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
            Schema Builder
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white">
          Live Column Configurator
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Add, remove, or reorder columns for any master page. Changes reflect
          instantly in the table.
        </p>
      </div>

      <div className="flex gap-6 items-start">
        {/* ── Left: Entity list ────────────────────────────────────────── */}
        <div className="w-52 shrink-0 rounded-xl bg-white/[0.03] border border-white/5 overflow-hidden">
          <p className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-white/5">
            Select Entity
          </p>
          <ul>
            {overview.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => setSelected(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 text-sm text-left transition-colors ${
                    selected === item.id
                      ? "bg-violet-500/15 text-violet-300 border-r-2 border-violet-500"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  }`}
                >
                  <span>{item.title}</span>
                  {hasOverride(item.id) && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0"
                      title="Customised"
                    />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* ── Right: Configurator ──────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-5">
          {structLoading || !structure ? (
            <div className="h-64 rounded-xl bg-white/5 animate-pulse" />
          ) : (
            <>
              {/* Entity pill + Reset */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-bold text-white">
                    {structure.title}
                  </h2>
                  {hasOverride(selected) && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/20 text-violet-400 border border-violet-500/30">
                      Modified
                    </span>
                  )}
                </div>
                <button
                  onClick={handleReset}
                  disabled={!hasOverride(selected)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors
                    disabled:opacity-30 disabled:cursor-not-allowed
                    border-white/10 text-slate-400 hover:text-white hover:border-white/20"
                >
                  ↺ Reset to Default
                </button>
              </div>

              {/* ── Section 1: Active columns ─────────────────────────── */}
              <div className="rounded-xl border border-white/5 overflow-hidden">
                <div className="px-4 py-3 bg-white/[0.03] border-b border-white/5 flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">
                    Active Columns
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-white/10 text-xs text-slate-400">
                      {activeColumns.length}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">↕ reorder · ✕ remove</p>
                </div>

                {activeColumns.length === 0 ? (
                  <div className="px-4 py-8 text-center text-slate-600 text-sm">
                    No active columns. Add some from the pool below.
                  </div>
                ) : (
                  <ul className="divide-y divide-white/5">
                    {activeColumns.map((col, i) => (
                      <li
                        key={col.key}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] group transition-colors"
                      >
                        {/* Reorder */}
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            onClick={() => moveUp(i)}
                            disabled={i === 0}
                            className="text-slate-600 hover:text-slate-300 disabled:opacity-20 leading-none text-xs"
                          >
                            ▲
                          </button>
                          <button
                            onClick={() => moveDown(i)}
                            disabled={i === activeColumns.length - 1}
                            className="text-slate-600 hover:text-slate-300 disabled:opacity-20 leading-none text-xs"
                          >
                            ▼
                          </button>
                        </div>

                        {/* Index */}
                        <span className="text-slate-600 text-xs w-5 text-right shrink-0">
                          {i + 1}
                        </span>

                        {/* Info */}
                        <div className="flex-1 min-w-0 flex items-center gap-3">
                          <span className="text-sm text-slate-200 font-medium truncate">
                            {col.label}
                          </span>
                          <span className="text-xs text-slate-500 font-mono truncate">
                            {col.key}
                          </span>
                        </div>

                        {/* Type badge */}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${TYPE_COLORS[col.type]}`}
                        >
                          {col.type}
                        </span>

                        {/* Remove */}
                        <button
                          onClick={() => removeColumn(col.key)}
                          className="text-slate-600 hover:text-rose-400 transition-colors shrink-0 opacity-0 group-hover:opacity-100"
                          title="Remove column"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* ── Section 2: Available from pool ───────────────────────── */}
              <div className="rounded-xl border border-white/5 overflow-hidden">
                <div className="px-4 py-3 bg-white/[0.03] border-b border-white/5">
                  <p className="text-sm font-semibold text-white">
                    Available Fields
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-white/10 text-xs text-slate-400">
                      {poolColumns.length}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fields in the schema not currently shown
                  </p>
                </div>

                {poolColumns.length === 0 ? (
                  <div className="px-4 py-8 text-center text-slate-600 text-sm">
                    All available fields are already active.
                  </div>
                ) : (
                  <div className="p-3 flex flex-wrap gap-2">
                    {poolColumns.map((col) => (
                      <button
                        key={col.key}
                        onClick={() => addFromPool(col)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm
                          bg-white/[0.04] border border-white/10 hover:border-violet-500/40
                          hover:bg-violet-500/10 text-slate-300 hover:text-white transition-all group"
                      >
                        <span className="text-violet-500 group-hover:text-violet-300 text-base leading-none">
                          +
                        </span>
                        <span className="font-medium">{col.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${TYPE_COLORS[col.type]}`}
                        >
                          {col.type}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* ── Section 3: Add custom column ──────────────────────────── */}
              <div className="rounded-xl border border-white/5 overflow-hidden">
                <div className="px-4 py-3 bg-white/[0.03] border-b border-white/5">
                  <p className="text-sm font-semibold text-white">
                    Add Custom Column
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Define a brand-new field key + label
                  </p>
                </div>
                <div className="p-4">
                  <div className="flex gap-3 flex-wrap">
                    {/* Label */}
                    <div className="flex-1 min-w-32">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Label
                      </label>
                      <input
                        type="text"
                        value={customForm.label}
                        onChange={(e) => {
                          const label = e.target.value;
                          setCustomForm((p) => ({
                            ...p,
                            label,
                            key:
                              p.key === autoSlugify(p.label)
                                ? autoSlugify(label)
                                : p.key,
                          }));
                        }}
                        placeholder="e.g. Region Code"
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-slate-200
                          placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500/40 hover:border-white/20 transition-all"
                      />
                    </div>
                    {/* Key */}
                    <div className="flex-1 min-w-32">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Key
                      </label>
                      <input
                        type="text"
                        value={customForm.key}
                        onChange={(e) =>
                          setCustomForm((p) => ({ ...p, key: e.target.value }))
                        }
                        placeholder="e.g. region_code"
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-slate-200
                          placeholder-slate-600 font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/40 hover:border-white/20 transition-all"
                      />
                    </div>
                    {/* Type */}
                    <div className="w-36">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Type
                      </label>
                      <select
                        value={customForm.type}
                        onChange={(e) =>
                          setCustomForm((p) => ({
                            ...p,
                            type: e.target.value as FieldType,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-slate-200
                          focus:outline-none focus:ring-2 focus:ring-violet-500/40 hover:border-white/20 transition-all [color-scheme:dark]"
                      >
                        {FIELD_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    {/* Add btn */}
                    <div className="flex items-end">
                      <button
                        onClick={handleAddCustom}
                        className="px-5 py-2 rounded-lg text-sm font-semibold bg-violet-600 hover:bg-violet-500
                          text-white transition-colors shadow-lg shadow-violet-500/20"
                      >
                        Add Column
                      </button>
                    </div>
                  </div>
                  {customError && (
                    <p className="text-xs text-rose-400 mt-2">{customError}</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
