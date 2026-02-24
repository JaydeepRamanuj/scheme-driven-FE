import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { getStructure, getData } from "../api/mockApi";
import type { StructureDef, DataRecord } from "../types";
import TableRenderer from "../builder/TableRenderer";
import FormModal from "../components/FormModal";
import { useSchema } from "../context/SchemaContext";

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
    const newRecord: DataRecord = { id: nextId++, ...formData } as DataRecord;
    setData((prev) => [...prev, newRecord]);
    setModalMode(null);
  };

  const handleEdit = (formData: Partial<DataRecord>) => {
    setData((prev) =>
      prev.map((r) => (r.id === editingRow?.id ? { ...r, ...formData } : r)),
    );
    setModalMode(null);
    setEditingRow(undefined);
  };

  const handleDelete = (id: number | string) => {
    setDeleteTarget(id);
  };

  const confirmDelete = () => {
    setData((prev) => prev.filter((r) => r.id !== deleteTarget));
    setDeleteTarget(null);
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
            {structure.table.columns.length}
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

      {/* Schema inspector pill (dev-facing) */}
      <details className="mt-2">
        <summary className="text-xs text-slate-600 cursor-pointer hover:text-slate-400 transition-colors select-none">
          🧬 View Page Schema (Structure API response)
        </summary>
        <pre className="mt-2 p-4 rounded-xl bg-black/40 border border-white/5 text-xs text-slate-400 overflow-x-auto">
          {JSON.stringify(structure, null, 2)}
        </pre>
      </details>

      {/* Create / Edit Modal */}
      <FormModal
        key={`${modalMode}-${editingRow?.id ?? "new"}`}
        isOpen={modalMode !== null}
        isEdit={modalMode === "edit"}
        title={structure.title}
        fields={structure.form.fields}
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
    </div>
  );
}
