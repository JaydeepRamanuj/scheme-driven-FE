import { useState } from "react";

// ─── Tiny syntax highlighter via pre+code ────────────────────────────────────
function Code({ children }: { children: string }) {
  return (
    <pre className="bg-[#0a0c14] border border-white/5 rounded-xl p-5 overflow-x-auto text-sm leading-relaxed font-mono text-slate-300 whitespace-pre">
      {children}
    </pre>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionLabel({ children }: { children: string }) {
  return (
    <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
      {children}
    </span>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
function Card({
  icon,
  title,
  body,
  accent = "indigo",
}: {
  icon: string;
  title: string;
  body: string;
  accent?: "indigo" | "violet" | "emerald" | "amber" | "sky" | "rose";
}) {
  const colors = {
    indigo: {
      bg: "bg-indigo-500/10",
      border: "border-indigo-500/20",
      text: "text-indigo-400",
    },
    violet: {
      bg: "bg-violet-500/10",
      border: "border-violet-500/20",
      text: "text-violet-400",
    },
    emerald: {
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      text: "text-emerald-400",
    },
    amber: {
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      text: "text-amber-400",
    },
    sky: {
      bg: "bg-sky-500/10",
      border: "border-sky-500/20",
      text: "text-sky-400",
    },
    rose: {
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
      text: "text-rose-400",
    },
  }[accent];
  return (
    <div
      className={`rounded-xl border ${colors.border} ${colors.bg} p-5 flex gap-4`}
    >
      <div className={`text-2xl leading-none mt-0.5 shrink-0`}>{icon}</div>
      <div>
        <p className={`font-semibold text-sm ${colors.text} mb-1`}>{title}</p>
        <p className="text-sm text-slate-400 leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

// ─── Step badge ───────────────────────────────────────────────────────────────
function Step({
  n,
  title,
  body,
  code,
}: {
  n: number;
  title: string;
  body: string;
  code?: string;
}) {
  return (
    <div className="flex gap-5">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-violet-300 text-sm font-bold shrink-0">
          {n}
        </div>
        <div className="flex-1 w-px bg-white/5 mt-2" />
      </div>
      <div className="pb-8 flex-1 min-w-0">
        <p className="font-semibold text-white mb-1">{title}</p>
        <p className="text-sm text-slate-400 mb-3 leading-relaxed">{body}</p>
        {code && <Code>{code}</Code>}
      </div>
    </div>
  );
}

// ─── Comparison table ─────────────────────────────────────────────────────────
function CompareRow({
  label,
  hardcoded,
  schemaDriven,
}: {
  label: string;
  hardcoded: string;
  schemaDriven: string;
}) {
  return (
    <tr className="border-t border-white/5 hover:bg-white/[0.02] transition-colors">
      <td className="px-4 py-3 text-sm font-medium text-slate-300">{label}</td>
      <td className="px-4 py-3 text-sm text-rose-400/80">{hardcoded}</td>
      <td className="px-4 py-3 text-sm text-emerald-400/90">{schemaDriven}</td>
    </tr>
  );
}

// ─── Tab ──────────────────────────────────────────────────────────────────────
const TABS = [
  "What is Schema-Driven UI",
  "How This App Uses It",
  "Extending to Production",
] as const;
type Tab = (typeof TABS)[number];

export default function LearnPage() {
  const [activeTab, setActiveTab] = useState<Tab>(TABS[0]);

  return (
    <div className="p-8 max-w-4xl">
      {/* Hero */}
      <div className="mb-10">
        <SectionLabel>Learning Centre</SectionLabel>
        <h1 className="text-3xl font-bold text-white mt-2 leading-tight">
          Schema-Driven UI —{" "}
          <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            From Concept to Production
          </span>
        </h1>
        <p className="text-slate-400 mt-3 text-base leading-relaxed max-w-2xl">
          A deep-dive into how metadata shapes interfaces instead of hardcoding
          them, how this demo is built on that principle, and how you can
          connect it to a real database in a production application.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-white/[0.03] border border-white/5 rounded-xl mb-8 w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === t
                ? "bg-violet-600 text-white shadow-lg shadow-violet-500/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 1 — What is Schema-Driven UI
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === TABS[0] && (
        <div className="space-y-10 animate-in fade-in duration-200">
          {/* Concept */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">The Core Idea</h2>
            <p className="text-slate-400 leading-relaxed">
              In a <strong className="text-slate-200">hardcoded</strong> UI you
              write a separate component for every entity — a{" "}
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded">
                CityTable
              </code>
              ,{" "}
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded">
                CountryForm
              </code>
              ,{" "}
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded">
                UserPage
              </code>
              , and so on. In a{" "}
              <strong className="text-slate-200">schema-driven</strong> UI you
              write those once and feed them <em>metadata</em> — a description
              of what fields exist, their types, labels, and validation rules —
              and the component generates the interface automatically.
            </p>

            {/* Diagram */}
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-6">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                {/* Hardcoded side */}
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-3">
                    Hardcoded ✗
                  </p>
                  <div className="space-y-2">
                    {[
                      "CityPage.tsx",
                      "CountryPage.tsx",
                      "UserPage.tsx",
                      "ProductPage.tsx",
                      "…and so on",
                    ].map((f) => (
                      <div
                        key={f}
                        className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/15 text-sm text-slate-300 font-mono"
                      >
                        {f}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex flex-col items-center justify-center py-8 text-slate-600">
                  <div className="w-px h-12 bg-white/5 md:hidden" />
                  <span className="hidden md:block text-2xl">vs</span>
                </div>

                {/* Schema-driven side */}
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3">
                    Schema-Driven ✓
                  </p>
                  <div className="space-y-2">
                    {[
                      {
                        label: "schema.json / API",
                        cls: "bg-violet-500/15 border-violet-500/20 text-violet-300",
                      },
                      {
                        label: "MasterPage.tsx (×1)",
                        cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
                      },
                      {
                        label: "TableRenderer.tsx (×1)",
                        cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
                      },
                      {
                        label: "FormRenderer.tsx (×1)",
                        cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
                      },
                    ].map((f) => (
                      <div
                        key={f.label}
                        className={`px-3 py-2 rounded-lg border text-sm font-mono ${f.cls}`}
                      >
                        {f.label}
                      </div>
                    ))}
                    <p className="text-xs text-slate-500 pt-1 pl-1">
                      → handles every entity automatically
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Why */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">Why Use It?</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Card
                icon="⚡"
                accent="violet"
                title="10× faster development"
                body="Add a new entity by adding a schema record — no new TSX file needed."
              />
              <Card
                icon="🔒"
                accent="indigo"
                title="Consistency by default"
                body="All pages share the same renderer so design rules are enforced everywhere."
              />
              <Card
                icon="🔄"
                accent="emerald"
                title="Runtime flexibility"
                body="Fields can be toggled, reordered, or added without a frontend redeploy."
              />
              <Card
                icon="♻️"
                accent="sky"
                title="DRY codebase"
                body="One TableRenderer, one FormRenderer, one MasterPage — zero duplication."
              />
            </div>
          </section>

          {/* Comparison table */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              Side-by-Side Comparison
            </h2>
            <div className="rounded-xl border border-white/5 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-white/[0.04]">
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Concern
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-rose-400/70">
                      Hardcoded UI
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-emerald-400/80">
                      Schema-Driven UI
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <CompareRow
                    label="Add a new entity"
                    hardcoded="Write a new page + form + table"
                    schemaDriven="Add one schema object / API record"
                  />
                  <CompareRow
                    label="Rename a field"
                    hardcoded="Find & replace across multiple files"
                    schemaDriven="Update the label in schema"
                  />
                  <CompareRow
                    label="Column visibility"
                    hardcoded="Code change + redeploy"
                    schemaDriven="User/admin configures at runtime"
                  />
                  <CompareRow
                    label="Validation rules"
                    hardcoded="Duplicated in every form"
                    schemaDriven="Centralised in field definitions"
                  />
                  <CompareRow
                    label="New field type"
                    hardcoded="Touches every form using that type"
                    schemaDriven="Add one renderer, works everywhere"
                  />
                  <CompareRow
                    label="Onboarding speed"
                    hardcoded="High — team must learn each page"
                    schemaDriven="Low — one mental model for all pages"
                  />
                </tbody>
              </table>
            </div>
          </section>

          {/* When not */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white">
              When <em>Not</em> to Use It
            </h2>
            <p className="text-slate-400 leading-relaxed text-sm">
              Schema-driven UI is a great default for CRUD-heavy admin panels
              and data-entry applications. It's a worse fit when:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Card
                icon="🎨"
                accent="amber"
                title="Highly custom layouts"
                body="When every page has a radically different design that a generic renderer can't capture."
              />
              <Card
                icon="🚀"
                accent="rose"
                title="Performance-critical UIs"
                body="Generic renderers add an abstraction layer; hand-tuned components can be faster."
              />
            </div>
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 2 — How this app uses it
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === TABS[1] && (
        <div className="space-y-10 animate-in fade-in duration-200">
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              Architecture of This Demo
            </h2>
            <p className="text-slate-400 leading-relaxed">
              This app has three simulated API layers —{" "}
              <strong className="text-slate-200">Overview</strong>,{" "}
              <strong className="text-slate-200">Structure</strong>, and{" "}
              <strong className="text-slate-200">Data</strong> — all mocked in{" "}
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded">
                src/api/mockApi.ts
              </code>
              . A single{" "}
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded">
                MasterPage
              </code>{" "}
              component handles every entity.
            </p>

            {/* Architecture flow */}
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 space-y-3">
              {[
                {
                  icon: "1",
                  color: "indigo",
                  label: "getOverview()",
                  desc: "Returns the list of entities — used to build the sidebar and create routes dynamically in App.tsx.",
                },
                {
                  icon: "2",
                  color: "violet",
                  label: "getStructure(entity)",
                  desc: "Returns the StructureDef: field definitions, default table columns, allAvailableColumns, form fields, and allowed actions.",
                },
                {
                  icon: "3",
                  color: "sky",
                  label: "getData(entity)",
                  desc: "Returns raw records. MasterPage feeds them to TableRenderer using whichever columns are currently active.",
                },
              ].map(({ icon, color, label, desc }) => {
                const c = {
                  indigo:
                    "bg-indigo-500/15 border-indigo-500/25 text-indigo-400",
                  violet:
                    "bg-violet-500/15 border-violet-500/25 text-violet-400",
                  sky: "bg-sky-500/15 border-sky-500/25 text-sky-400",
                }[color];
                return (
                  <div
                    key={label}
                    className={`flex gap-4 items-start p-4 rounded-lg border ${c}`}
                  >
                    <span className="text-lg font-bold shrink-0">{icon}</span>
                    <div>
                      <code className="font-mono text-sm font-bold">
                        {label}
                      </code>
                      <p className="text-sm text-slate-400 mt-0.5">{desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* StructureDef walkthrough */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              The Schema Shape (
              <code className="text-violet-300 font-mono text-lg">
                StructureDef
              </code>
              )
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Everything about an entity lives in its{" "}
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded">
                StructureDef
              </code>
              . The renderers consult this object — they never know "city" or
              "country", only columns and fields.
            </p>
            <Code>{`// src/types/index.ts
export interface StructureDef {
  key: string;                    // "city"
  title: string;                  // "Cities"
  description: string;

  table: {
    columns: ColumnDef[];         // default visible columns (3 shown by default)
  };
  // Full pool — Schema Builder picks from here
  allAvailableColumns: ColumnDef[];

  form: {
    fields: FieldDef[];           // used by FormRenderer to build Create/Edit forms
  };
  actions: ("create"|"edit"|"delete")[];
}

export interface ColumnDef {
  key: string;     // data property name
  label: string;   // header label
  type: FieldType; // "text" | "number" | "boolean" | "date"
}

export interface FieldDef extends ColumnDef {
  required?: boolean;
}`}</Code>
          </section>

          {/* Component flow */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">Component Flow</h2>
            <div className="space-y-0">
              <Step
                n={1}
                title="App.tsx — dynamic routing"
                body="On startup, getOverview() is called. The returned items populate the sidebar AND generate route definitions. No hardcoded routes exist for individual entities."
                code={`// A single route handles ALL entities
<Route path="/masters/:entity" element={<MasterPage />} />`}
              />
              <Step
                n={2}
                title="MasterPage — orchestrator"
                body="Reads :entity from URL, fetches structure + data. Checks SchemaContext for column overrides. Passes the active column list to TableRenderer and field list to FormRenderer."
                code={`const { columnOverrides, hasOverride } = useSchema();
const activeColumns = hasOverride(entity)
  ? columnOverrides[entity]      // user's custom selection
  : structure.table.columns;    // default from schema`}
              />
              <Step
                n={3}
                title="TableRenderer — generic table"
                body="Receives columns[] + data[]. Renders headers and cells dynamically. Hands each cell value to FieldRenderer for type-aware display (dates, booleans, numbers, text)."
                code={`columns.map(col =>
  <td key={col.key}>
    <FieldRenderer value={row[col.key]} type={col.type} />
  </td>
)`}
              />
              <Step
                n={4}
                title="FormRenderer — generic form"
                body="Receives fields[] from the structure's form definition. Builds the correct input type (checkbox for boolean, date picker for date, etc.) and runs required-field validation before submit."
                code={`field.type === 'boolean' ? <input type="checkbox" /> :
field.type === 'date'    ? <input type="date" />     :
field.type === 'number'  ? <input type="number" />   :
                           <input type="text" />`}
              />
              <Step
                n={5}
                title="SchemaContext — runtime column overrides"
                body="A React context stores per-entity column arrays. The Schema Builder writes to it; MasterPage reads from it. No page reload or API call required — changes are instant."
              />
            </div>
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 3 — Extending to production
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === TABS[2] && (
        <div className="space-y-10 animate-in fade-in duration-200">
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              From Mock to Real Database
            </h2>
            <p className="text-slate-400 leading-relaxed">
              The demo has three mock functions. In production each becomes a
              real backend endpoint. The frontend code stays{" "}
              <strong className="text-slate-200">exactly the same</strong> —
              only the data source changes.
            </p>
            <div className="rounded-xl border border-white/5 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-white/[0.04]">
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Mock function
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Production equivalent
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <CompareRow
                    label="getOverview()"
                    hardcoded="GET /api/meta/overview"
                    schemaDriven="Returns entity list from a DB meta table or config file"
                  />
                  <CompareRow
                    label="getStructure(entity)"
                    hardcoded="GET /api/meta/structure/:entity"
                    schemaDriven="Returns StructureDef stored in DB or generated from ORM model"
                  />
                  <CompareRow
                    label="getData(entity)"
                    hardcoded="GET /api/:entity/list"
                    schemaDriven="Paginable CRUD endpoint per entity"
                  />
                </tbody>
              </table>
            </div>
          </section>

          {/* Backend schema storage */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              Option A — Schema Stored in DB
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Store{" "}
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded">
                StructureDef
              </code>{" "}
              records in a
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded mx-1">
                entity_schemas
              </code>{" "}
              table. Admins edit schemas via a separate admin UI; the frontend
              fetches them on demand.
            </p>
            <Code>{`-- PostgreSQL schema table
CREATE TABLE entity_schemas (
  entity_key   TEXT PRIMARY KEY,    -- "city", "product", …
  title        TEXT NOT NULL,
  description  TEXT,
  schema_json  JSONB NOT NULL,      -- serialised StructureDef
  updated_at   TIMESTAMPTZ DEFAULT now()
);

-- Express endpoint
app.get('/api/meta/structure/:entity', async (req, res) => {
  const row = await db.query(
    'SELECT schema_json FROM entity_schemas WHERE entity_key = $1',
    [req.params.entity]
  );
  res.json(row.rows[0].schema_json);
});`}</Code>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Card
                icon="✅"
                accent="emerald"
                title="Admin-editable schemas"
                body="Non-developers can add/rename fields without touching code."
              />
              <Card
                icon="✅"
                accent="indigo"
                title="Versioning possible"
                body="Add a version column to track schema history and roll back."
              />
            </div>
          </section>

          {/* ORM-derived schemas */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              Option B — Schema Derived from ORM Models
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Introspect your ORM model (Prisma, TypeORM, Drizzle) at startup
              and auto-generate the
              <code className="text-violet-300 bg-violet-500/10 px-1 rounded mx-1">
                StructureDef
              </code>
              . Decorators or Zod schemas become the single source of truth.
            </p>
            <Code>{`// Using Prisma DMMF (Data Model Meta Format)
import { Prisma } from '@prisma/client';

function modelToStructureDef(modelName: string): StructureDef {
  const model = Prisma.dmmf.datamodel.models
    .find(m => m.name.toLowerCase() === modelName);

  const columns: ColumnDef[] = model.fields
    .filter(f => f.kind === 'scalar')
    .map(f => ({
      key:   f.name,
      label: toTitleCase(f.name),
      type:  prismaTypeToFieldType(f.type), // "String" → "text", etc.
    }));

  return { key: modelName, title: pluralise(modelName), columns, … };
}`}</Code>
            <Card
              icon="⚡"
              accent="violet"
              title="Zero schema maintenance"
              body="Add a column to your Prisma schema → it automatically appears in the UI on next deploy."
            />
          </section>

          {/* Column overrides in DB */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              Persisting Schema Builder Overrides
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Right now overrides live in React state and are lost on refresh.
              In production, persist them per-user or per-role:
            </p>
            <Code>{`-- User-level column preferences
CREATE TABLE user_column_prefs (
  user_id    UUID REFERENCES users(id),
  entity_key TEXT,
  columns    JSONB NOT NULL,   -- ColumnDef[]
  PRIMARY KEY (user_id, entity_key)
);

// On load in MasterPage (replace SchemaContext initialisation)
const savedCols = await fetch(
  \`/api/prefs/columns/\${entity}\`
).then(r => r.json());

// On save (replace setEntityColumns call)
await fetch(\`/api/prefs/columns/\${entity}\`, {
  method: 'PUT',
  body: JSON.stringify({ columns: activeColumns }),
});`}</Code>
          </section>

          {/* Full stack diagram */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              Production Stack at a Glance
            </h2>
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 space-y-3">
              {[
                {
                  layer: "Database",
                  tech: "PostgreSQL / MySQL",
                  desc: "Stores entity data + entity_schemas + user_column_prefs",
                  color: "amber",
                },
                {
                  layer: "API",
                  tech: "Express / tRPC / FastAPI",
                  desc: "GET /meta/overview · /meta/structure/:e · GET+POST /entity/:e",
                  color: "sky",
                },
                {
                  layer: "Auth",
                  tech: "JWT / Session",
                  desc: "Role-based schema visibility (admins see all columns)",
                  color: "rose",
                },
                {
                  layer: "Cache",
                  tech: "Redis",
                  desc: "Cache StructureDef responses — they rarely change",
                  color: "emerald",
                },
                {
                  layer: "Frontend",
                  tech: "React (this demo)",
                  desc: "MasterPage · TableRenderer · FormRenderer · SchemaContext",
                  color: "violet",
                },
              ].map(({ layer, tech, desc, color }) => {
                const cls = {
                  amber: "border-amber-500/20 bg-amber-500/8 text-amber-400",
                  sky: "border-sky-500/20 bg-sky-500/8 text-sky-400",
                  rose: "border-rose-500/20 bg-rose-500/8 text-rose-400",
                  emerald:
                    "border-emerald-500/20 bg-emerald-500/8 text-emerald-400",
                  violet:
                    "border-violet-500/20 bg-violet-500/8 text-violet-400",
                }[color];
                return (
                  <div
                    key={layer}
                    className={`flex items-start gap-4 p-4 rounded-lg border ${cls}`}
                  >
                    <div className="w-24 shrink-0">
                      <p className="text-xs font-bold uppercase tracking-wider">
                        {layer}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono leading-tight">
                        {tech}
                      </p>
                    </div>
                    <p className="text-sm text-slate-400">{desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Next steps */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">
              Suggested Next Steps
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Card
                icon="1️⃣"
                accent="indigo"
                title="Replace mockApi with fetch()"
                body="Swap each mock function for a real fetch call — the components don't need changing."
              />
              <Card
                icon="2️⃣"
                accent="violet"
                title="Add a /meta/structure endpoint"
                body="Return StructureDef JSON from your backend; pick Option A or B above."
              />
              <Card
                icon="3️⃣"
                accent="emerald"
                title="Persist column prefs"
                body="Save SchemaContext state to the backend so overrides survive page refresh."
              />
              <Card
                icon="4️⃣"
                accent="sky"
                title="Add role-based columns"
                body="Extend StructureDef with a roles[] field per column; filter on the server."
              />
              <Card
                icon="5️⃣"
                accent="amber"
                title="Pagination & search"
                body="Add pagination params and a search field to getData(); TableRenderer queries via query params."
              />
              <Card
                icon="6️⃣"
                accent="rose"
                title="Validation on the server"
                body="Mirror required/type rules in your Zod/Joi schema for defence-in-depth."
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
