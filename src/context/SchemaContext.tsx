import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { ColumnDef } from "../types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SchemaContextValue {
  /** Per-entity column override. null = use structure default. */
  columnOverrides: Record<string, ColumnDef[]>;
  /** Replace active columns for an entity */
  setEntityColumns: (entityId: string, cols: ColumnDef[]) => void;
  /** Revert an entity back to the default structure columns */
  resetEntityColumns: (entityId: string) => void;
  /** Check whether an entity has a user override in place */
  hasOverride: (entityId: string) => boolean;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const SchemaContext = createContext<SchemaContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function SchemaProvider({ children }: { children: ReactNode }) {
  const [columnOverrides, setColumnOverrides] = useState<
    Record<string, ColumnDef[]>
  >({});

  const setEntityColumns = useCallback(
    (entityId: string, cols: ColumnDef[]) => {
      setColumnOverrides((prev) => ({ ...prev, [entityId]: cols }));
    },
    [],
  );

  const resetEntityColumns = useCallback((entityId: string) => {
    setColumnOverrides((prev) => {
      const next = { ...prev };
      delete next[entityId];
      return next;
    });
  }, []);

  const hasOverride = useCallback(
    (entityId: string) => entityId in columnOverrides,
    [columnOverrides],
  );

  return (
    <SchemaContext.Provider
      value={{
        columnOverrides,
        setEntityColumns,
        resetEntityColumns,
        hasOverride,
      }}
    >
      {children}
    </SchemaContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSchema(): SchemaContextValue {
  const ctx = useContext(SchemaContext);
  if (!ctx) throw new Error("useSchema must be used within <SchemaProvider>");
  return ctx;
}
