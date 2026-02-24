import type { ColumnDef, DataRecord, ActionType } from "../types";
import FieldRenderer from "./FieldRenderer";

interface TableRendererProps {
  columns: ColumnDef[];
  data: DataRecord[];
  actions: ActionType[];
  onEdit: (row: DataRecord) => void;
  onDelete: (id: number | string) => void;
}

export default function TableRenderer({
  columns,
  data,
  actions,
  onEdit,
  onDelete,
}: TableRendererProps) {
  const canEdit = actions.includes("edit");
  const canDelete = actions.includes("delete");
  const showActions = canEdit || canDelete;

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-500">
        <svg
          className="w-12 h-12 mb-3 opacity-40"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
          />
        </svg>
        <p className="text-sm font-medium">No records found</p>
        <p className="text-xs mt-1 text-slate-600">
          Create one using the button above.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-white/5">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-white/5 border-b border-white/5">
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400 w-12">
              #
            </th>
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                {col.label}
              </th>
            ))}
            {showActions && (
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {data.map((row, idx) => (
            <tr
              key={row.id}
              className="hover:bg-white/[0.03] transition-colors duration-150 group"
            >
              <td className="px-4 py-3 text-slate-600 text-xs">{idx + 1}</td>
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3">
                  <FieldRenderer value={row[col.key]} type={col.type} />
                </td>
              ))}
              {showActions && (
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {canEdit && (
                      <button
                        onClick={() => onEdit(row)}
                        className="px-3 py-1 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-500/30 transition-colors"
                      >
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => onDelete(row.id)}
                        className="px-3 py-1 rounded-md text-xs font-medium bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30 transition-colors"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
