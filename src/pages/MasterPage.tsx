import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { getStructure, getData } from "../api/mockApi";
import type { StructureDef, DataRecord } from "../types";
import TableRenderer from "../builder/TableRenderer";
import FormModal from "../components/FormModal";
import { useSchema } from "../context/SchemaContext";
import ApiToast, { type ApiToastState } from "../components/ApiToast";

type ModalMode = "create" | "edit" | null;

let nextId = 100; // simple id generator for new records

export default function MasterPage() {
  const { entity } = useParams<{ entity: string }>();
  const { columnOverrides, hasOverride } = useSchema();

  const [structure, setStructure] = useState<StructureDef | null>(null);
  const [data, setData] = useState<DataRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingRow, setEditingRow] = useState<DataRecord | undefined>(
    undefined,
  );
  const [deleteTarget, setDeleteTarget] = useState<number | string | null>(
    null,
  );
  const [toast, setToast] = useState<ApiToastState | null>(null);

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  const runToast = async (
    toastBase: Omit<ApiToastState, "phase">,
    commit: () => void,
  ) => {
    setToast({ ...toastBase, phase: "loading" });
    await delay(3000);
    commit();
    setToast({ ...toastBase, phase: "success" });
    await delay(2000);
    setToast(null);
  };

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!entity) return;
    setLoading(true);
    setError(null);
    try {
      const [s, d] = await Promise.all([getStructure(entity), getData(entity)]);
      setStructure(s);
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load page.");
    } finally {
      setLoading(false);
    }
  }, [entity]);

  useEffect(() => {
    load();
  }, [load]);

  // ── CRUD Handlers ──────────────────────────────────────────────────────────
  const handleCreate = (formData: Partial<DataRecord>) => {
    setModalMode(null);
    const newRecord: DataRecord = { id: nextId++, ...formData } as DataRecord;
    runToast(
      {
        method: "POST",
        endpoint: `/api/${entity}`,
        body: formData as Record<string, unknown>,
      },
      () => setData((prev) => [...prev, newRecord]),
    );
  };

  const handleEdit = (formData: Partial<DataRecord>) => {
    const targetId = editingRow?.id;
    setModalMode(null);
    setEditingRow(undefined);
    runToast(
      {
        method: "PATCH",
        endpoint: `/api/${entity}/${targetId}`,
        body: formData as Record<string, unknown>,
      },
      () =>
        setData((prev) =>
          prev.map((r) => (r.id === targetId ? { ...r, ...formData } : r)),
        ),
    );
  };

  const handleDelete = (id: number | string) => {
    setDeleteTarget(id);
  };

  const confirmDelete = () => {
    const targetId = deleteTarget;
    setDeleteTarget(null);
    runToast({ method: "DELETE", endpoint: `/api/${entity}/${targetId}` }, () =>
      setData((prev) => prev.filter((r) => r.id !== targetId)),
    );
  };

  // ── Loading State ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-8 w-56 bg-white/5 rounded-lg" />
        <div className="h-4 w-80 bg-white/5 rounded" />
        <div className="h-64 bg-white/5 rounded-xl" />
      </div>
    );
  }

  if (error || !structure) {
    return (
      <div className="p-8">
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-6 text-rose-400">
          <p className="font-semibold">Error loading page</p>
          <p className="text-sm mt-1 text-rose-500">{error}</p>
        </div>
      </div>
    );
  }

  const canCreate = structure.actions.includes("create");

  // Use schema context override if set, else fall back to structure default
  const activeColumns =
    entity && hasOverride(entity)
      ? (columnOverrides[entity] ?? structure.table.columns)
      : structure.table.columns;

  // Form fields scoped to whichever columns are currently active.
  // In production the server returns exactly the fields it expects on write;
  // here we mirror that by filtering to match the visible projection.
  const activeColumnKeys = new Set(activeColumns.map((c) => c.key));
  const activeFields = structure.form.fields.filter((f) =>
    activeColumnKeys.has(f.key),
  );

  return (
    <div className="p-8 space-y-6">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Master
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white">{structure.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{structure.description}</p>
        </div>

        {canCreate && (
          <button
            onClick={() => {
              setEditingRow(undefined);
              setModalMode("create");
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold
              bg-indigo-600 hover:bg-indigo-500 text-white transition-colors
              shadow-lg shadow-indigo-500/20 shrink-0"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Add New
          </button>
        )}
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.03] border border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Total Records</span>
          <span className="text-sm font-bold text-white">{data.length}</span>
        </div>
        <div className="w-px h-4 bg-white/10" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Columns</span>
          <span className="text-sm font-bold text-white">
            {activeColumns.length}
          </span>
        </div>
        <div className="w-px h-4 bg-white/10" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Actions</span>
          <div className="flex gap-1">
            {structure.actions.map((a) => (
              <span
                key={a}
                className="px-1.5 py-0.5 rounded text-[10px] font-medium uppercase
                  bg-indigo-500/15 text-indigo-400 border border-indigo-500/20"
              >
                {a}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Schema-update callout (visible when override is active) ────────── */}
      {entity && hasOverride(entity) && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl border border-violet-500/25 bg-violet-500/8">
          {/* Pulse dot — simulates a live signal */}
          <span className="mt-0.5 shrink-0 relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-violet-500" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-violet-300 leading-snug">
              Schema updated — table re-rendered from new schema definition
            </p>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              In production,{" "}
              <code className="text-violet-300 bg-violet-500/15 px-1 rounded font-mono">
                GET /api/meta/structure/{entity}
              </code>{" "}
              would return this updated{" "}
              <code className="text-violet-300 bg-violet-500/15 px-1 rounded font-mono">
                StructureDef
              </code>
              . The table below is rendered <em>purely</em> from that schema —
              not from hardcoded columns. The underlying data rows are
              unchanged; only the schema projection changed.
            </p>
          </div>
        </div>
      )}

      {/* Table */}
      <TableRenderer
        columns={activeColumns}
        data={data}
        actions={structure.actions}
        onEdit={(row) => {
          setEditingRow(row);
          setModalMode("edit");
        }}
        onDelete={handleDelete}
      />

      {/* ── Schema Inspector ─────────────────────────────────────────────── */}
      <details className="group" open>
        <summary className="flex items-center gap-2 cursor-pointer select-none list-none">
          <div className="flex items-center gap-2 flex-1">
            <svg
              className="w-3.5 h-3.5 text-slate-600 group-open:text-violet-400 transition-colors"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
              />
            </svg>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-600 group-open:text-slate-400 transition-colors">
              Active Schema
            </span>
            {entity && hasOverride(entity) ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/15 text-violet-400 border border-violet-500/25">
                Custom
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/5 text-slate-500 border border-white/10">
                Default
              </span>
            )}
          </div>
          <svg
            className="w-3.5 h-3.5 text-slate-600 transition-transform group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </summary>

        <div className="mt-3 rounded-xl border border-white/5 overflow-hidden">
          {/* Column rows */}
          <div className="divide-y divide-white/5">
            {activeColumns.map((col, i) => {
              const typeColor = {
                text: "bg-sky-500/15 text-sky-400 border-sky-500/20",
                number: "bg-amber-500/15 text-amber-400 border-amber-500/20",
                boolean:
                  "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
                date: "bg-violet-500/15 text-violet-400 border-violet-500/20",
              }[col.type];
              return (
                <div
                  key={col.key}
                  className="flex items-center gap-4 px-4 py-2.5 bg-white/1.5 hover:bg-white/3 transition-colors"
                >
                  <span className="text-slate-600 text-xs w-5 text-right shrink-0 font-mono">
                    {i + 1}
                  </span>
                  {/* label */}
                  <span className="flex-1 text-sm text-slate-200 font-medium">
                    {col.label}
                  </span>
                  {/* key */}
                  <code className="text-xs text-slate-500 font-mono bg-white/5 px-1.5 py-0.5 rounded">
                    {col.key}
                  </code>
                  {/* type badge */}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${typeColor}`}
                  >
                    {col.type}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Collapsible JSON — active columns */}
          <details className="border-t border-white/5">
            <summary className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-600 cursor-pointer hover:text-slate-400 transition-colors select-none list-none flex items-center gap-1.5">
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 10h16M4 14h8"
                />
              </svg>
              Active Columns JSON
            </summary>
            <pre className="px-4 py-3 text-[11px] leading-relaxed text-slate-400 font-mono overflow-x-auto bg-black/30">
              {JSON.stringify(activeColumns, null, 2)}
            </pre>
          </details>

          {/* Collapsible JSON — full structure */}
          <details className="border-t border-white/5">
            <summary className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-600 cursor-pointer hover:text-slate-400 transition-colors select-none list-none flex items-center gap-1.5">
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 10h16M4 14h8"
                />
              </svg>
              Full Structure (API Response)
            </summary>
            <pre className="px-4 py-3 text-[11px] leading-relaxed text-slate-400 font-mono overflow-x-auto bg-black/30">
              {JSON.stringify(structure, null, 2)}
            </pre>
          </details>
        </div>
      </details>

      {/* Create / Edit Modal */}
      <FormModal
        key={`${modalMode}-${editingRow?.id ?? "new"}`}
        isOpen={modalMode !== null}
        isEdit={modalMode === "edit"}
        title={structure.title}
        fields={activeFields}
        initialData={editingRow}
        onSubmit={modalMode === "edit" ? handleEdit : handleCreate}
        onClose={() => {
          setModalMode(null);
          setEditingRow(undefined);
        }}
      />

      {/* Delete Confirmation */}
      {deleteTarget !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative bg-[#13151f] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-rose-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-white text-sm">
                  Delete Record
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  This action cannot be undone.
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-400 mb-5">
              Are you sure you want to permanently delete record{" "}
              <span className="text-white font-mono">#{deleteTarget}</span>?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-2 rounded-lg text-sm font-medium text-slate-400
                  hover:text-slate-200 bg-white/5 hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-2 rounded-lg text-sm font-semibold text-white
                  bg-rose-600 hover:bg-rose-500 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── API Request Toast ──────────────────────────────────────────────── */}
      {toast && (
        <ApiToast
          phase={toast.phase}
          method={toast.method}
          endpoint={toast.endpoint}
          body={toast.body}
        />
      )}
    </div>
  );
}
