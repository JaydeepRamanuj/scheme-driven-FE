import { useState } from "react";
import type { FieldDef, DataRecord } from "../types";

interface FormRendererProps {
  fields: FieldDef[];
  initialData?: Partial<DataRecord>;
  onSubmit: (data: Partial<DataRecord>) => void;
  onCancel: () => void;
  isEdit: boolean;
}

export default function FormRenderer({
  fields,
  initialData = {},
  onSubmit,
  onCancel,
  isEdit,
}: FormRendererProps) {
  const [formData, setFormData] = useState<Partial<DataRecord>>(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // No useEffect needed here.
  // FormModal passes a `key` prop that changes on open/mode
  // switch, so this component remounts with fresh state each time.

  const handleChange = (key: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    fields.forEach((field) => {
      if (field.required) {
        const val = formData[field.key];
        if (val === undefined || val === null || val === "") {
          newErrors[field.key] = `${field.label} is required.`;
        }
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {fields.map((field) => (
        <div key={field.key}>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>

          {field.type === "boolean" ? (
            <label className="flex items-center gap-3 cursor-pointer">
              <div className="relative">
                <input
                  type="checkbox"
                  id={`field-${field.key}`}
                  checked={Boolean(formData[field.key])}
                  onChange={(e) => handleChange(field.key, e.target.checked)}
                  className="sr-only peer"
                />
                <div
                  className="w-10 h-6 bg-slate-700 rounded-full peer
                  peer-checked:bg-indigo-600 transition-colors border border-white/10"
                />
                <div
                  className="absolute top-1 left-1 w-4 h-4 bg-slate-300 rounded-full
                  peer-checked:translate-x-4 transition-transform"
                />
              </div>
              <span className="text-sm text-slate-300">
                {formData[field.key] ? "Yes" : "No"}
              </span>
            </label>
          ) : field.type === "number" ? (
            <input
              type="number"
              id={`field-${field.key}`}
              value={
                formData[field.key] !== undefined
                  ? String(formData[field.key])
                  : ""
              }
              onChange={(e) =>
                handleChange(
                  field.key,
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              className={`w-full px-3 py-2 rounded-lg bg-white/5 border text-sm text-slate-200
                placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all
                ${errors[field.key] ? "border-rose-500/60" : "border-white/10 hover:border-white/20"}`}
              placeholder={`Enter ${field.label.toLowerCase()}`}
            />
          ) : field.type === "date" ? (
            <input
              type="date"
              id={`field-${field.key}`}
              value={String(formData[field.key] ?? "")}
              onChange={(e) => handleChange(field.key, e.target.value)}
              className={`w-full px-3 py-2 rounded-lg bg-white/5 border text-sm text-slate-200
                focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all
                [color-scheme:dark]
                ${errors[field.key] ? "border-rose-500/60" : "border-white/10 hover:border-white/20"}`}
            />
          ) : (
            <input
              type="text"
              id={`field-${field.key}`}
              value={String(formData[field.key] ?? "")}
              onChange={(e) => handleChange(field.key, e.target.value)}
              className={`w-full px-3 py-2 rounded-lg bg-white/5 border text-sm text-slate-200
                placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all
                ${errors[field.key] ? "border-rose-500/60" : "border-white/10 hover:border-white/20"}`}
              placeholder={`Enter ${field.label.toLowerCase()}`}
            />
          )}

          {errors[field.key] && (
            <p className="text-xs text-rose-400 mt-1">{errors[field.key]}</p>
          )}
        </div>
      ))}

      <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-sm font-medium text-slate-400
            hover:text-slate-200 hover:bg-white/5 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-5 py-2 rounded-lg text-sm font-semibold bg-indigo-600
            hover:bg-indigo-500 text-white transition-colors shadow-lg shadow-indigo-500/20"
        >
          {isEdit ? "Save Changes" : "Create Record"}
        </button>
      </div>
    </form>
  );
}
