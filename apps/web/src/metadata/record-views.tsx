import type { Field, FieldOf, ListView, MetadataResponse, RecordData } from "@overprint/contract"
import { isVisible, withFormulas } from "@overprint/contract"
import { ArrowDown, ArrowUp } from "lucide-react"
import type { ReactNode } from "react"
import { ToneLabel } from "@/components/tone.tsx"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { Ink } from "@/xray/ink.tsx"
import { FieldDisplay, rendererFor } from "./field-registry.tsx"

export interface Sort {
  field: string
  direction: "asc" | "desc"
}

interface ViewProps {
  metadata: MetadataResponse
  view: ListView
  records: RecordData[]
  /** Wraps a record's name. The view doesn't decide what a click does. */
  link: (record: RecordData, children: ReactNode) => ReactNode
  sort?: Sort | undefined
  onSort?: (sort: Sort) => void
}

const fieldsOf = (metadata: MetadataResponse, names: string[]): Field[] => names.flatMap((name) => metadata.object.fields.find((field) => field.apiName === name) ?? [])

// #region record-table
export function RecordTable({ metadata, view, records, link, sort, onSort }: ViewProps) {
  const columns = fieldsOf(metadata, view.columns)
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {columns.map((field) => {
            const active = sort?.field === field.apiName ? sort.direction : undefined
            const label = <Ink kind="schema" from={`object.fields[${field.apiName}].label`}>{field.label}</Ink>
            return (
              <TableHead key={field.apiName} aria-sort={active === "asc" ? "ascending" : active === "desc" ? "descending" : undefined} className={cn(rendererFor(field).align === "right" && "text-right")}>
                {onSort ? (
                  <button type="button" className="inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50" onClick={() => onSort({ field: field.apiName, direction: active === "asc" ? "desc" : "asc" })}>
                    {label}
                    {active === "asc" && <ArrowUp className="size-3" aria-hidden />}
                    {active === "desc" && <ArrowDown className="size-3" aria-hidden />}
                  </button>
                ) : label}
              </TableHead>
            )
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {records.map((record) => (
          <TableRow key={record.id}>
            {columns.map((field) => {
              const cell = <Ink kind={field.type === "formula" ? "rule" : "data"} from={`records[${record.id}].fields.${field.apiName}`}><FieldDisplay field={field} value={record.fields[field.apiName]} /></Ink>
              return (
                <TableCell key={field.apiName} className={cn("max-w-72 truncate", rendererFor(field).align === "right" && "text-right tabular-nums")}>
                  {field.apiName === metadata.object.nameField ? link(record, cell) : cell}
                </TableCell>
              )
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
// #endregion

/** The same view data drawn as columns. Which one to use is the view's `type`. */
export function RecordBoard({ metadata, view, records, link }: ViewProps) {
  const group = metadata.object.fields.find((field): field is FieldOf<"select"> => field.apiName === view.groupBy && field.type === "select")
  if (!group) return <RecordTable metadata={metadata} view={view} records={records} link={link} />
  const details = fieldsOf(metadata, view.columns).filter((field) => field.apiName !== metadata.object.nameField)
  return (
    <div className="flex gap-3 overflow-x-auto p-3">
      {group.options.map((option) => {
        const members = records.filter((record) => record.fields[group.apiName]?.value === option.value)
        return (
          <section key={option.value} aria-label={option.label} className="w-60 shrink-0 rounded-lg bg-muted/70 p-2">
            <h2 className="flex items-center justify-between px-1.5 py-1 text-sm font-semibold">
              <Ink kind="schema" from={`object.fields[${group.apiName}].options[${option.value}]`}><ToneLabel tone={option.tone}>{option.label}</ToneLabel></Ink>
              <span className="font-normal text-muted-foreground tabular-nums">{members.length}</span>
            </h2>
            <ul className="mt-1 space-y-2">
              {members.map((record) => (
                <li key={record.id} className="rounded-md border bg-card p-2.5 text-sm">
                  <p className="font-medium">{link(record, <Ink kind="data" from={`records[${record.id}].name`}>{record.name}</Ink>)}</p>
                  {details.map((field) => (
                    <p key={field.apiName} className="truncate text-muted-foreground"><Ink kind="data" from={`records[${record.id}].fields.${field.apiName}`}><FieldDisplay field={field} value={record.fields[field.apiName]} /></Ink></p>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

const viewRegistry: Record<ListView["type"], (props: ViewProps) => ReactNode> = { table: RecordTable, board: RecordBoard }

export function RecordCollection(props: ViewProps) {
  const View = viewRegistry[props.view.type] ?? RecordTable
  return <View {...props} />
}

/** Read-only page for one record, using the same layout and visibility rules as the form. */
export function RecordDetails({ metadata, record, referenceLink }: { metadata: MetadataResponse; record: RecordData; referenceLink?: (object: string, id: string, children: ReactNode) => ReactNode }) {
  const scope = withFormulas(metadata.object, Object.fromEntries(Object.entries(record.fields).map(([name, { value }]) => [name, value])))
  return (
    <div className="@container divide-y">
      {metadata.layout.sections.map((section) => {
        const items = section.items.filter((item) => isVisible(item, scope))
        if (items.length === 0) return null
        return (
          <section key={section.id} className="grid gap-4 py-5 first:pt-0 last:pb-0 @2xl:grid-cols-[9rem_1fr]">
            <h2 className="font-semibold"><Ink kind="schema" from={`layout.sections[${section.id}].title`}>{section.title}</Ink></h2>
            <dl className="grid gap-x-6 gap-y-4 text-sm @md:grid-cols-2">
              {fieldsOf(metadata, items.map((item) => item.field)).map((field) => {
                const value = record.fields[field.apiName]
                const shown = <Ink kind={field.type === "formula" ? "rule" : "data"} from={`record.fields.${field.apiName}`}><FieldDisplay field={field} value={value} /></Ink>
                return (
                  <div key={field.apiName} className={cn(items.find((item) => item.field === field.apiName)?.span === 2 && "@md:col-span-2")}>
                    <dt className="text-muted-foreground"><Ink kind="schema" from={`object.fields[${field.apiName}].label`}>{field.label}</Ink></dt>
                    <dd className="mt-0.5 font-medium">{field.type === "reference" && typeof value?.value === "string" && referenceLink ? referenceLink(field.to, value.value, shown) : shown}</dd>
                  </div>
                )
              })}
            </dl>
          </section>
        )
      })}
    </div>
  )
}
