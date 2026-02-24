// ─── Entity Types ────────────────────────────────────────────────────────────

export interface OverviewItem {
  id: string;
  title: string;
  path: string;
  structureKey: string;
}

// ─── Structure / Schema Types ─────────────────────────────────────────────────

export type FieldType = 'text' | 'number' | 'boolean' | 'date';
export type ActionType = 'create' | 'edit' | 'delete';

export interface ColumnDef {
  key: string;
  label: string;
  type: FieldType;
}

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
}

export interface StructureDef {
  title: string;
  description: string;
  /** Default visible columns (subset of allAvailableColumns) */
  table: {
    columns: ColumnDef[];
  };
  /** Full pool of all possible columns, including hidden ones */
  allAvailableColumns: ColumnDef[];
  form: {
    fields: FieldDef[];
  };
  actions: ActionType[];
}

// ─── Data Types ───────────────────────────────────────────────────────────────

export type DataRecord = Record<string, unknown> & { id: number | string };
