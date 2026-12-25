import { checkResultSchema, versionSummarySchema, type Change, type CheckResult, type FieldType, type MetadataResponse, type ObjectBundle, type Severity, type StudioState } from "@overprint/contract"
import { useQueryClient } from "@tanstack/react-query"
import { Check, CircleSlash, Plus, TriangleAlert } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { NamedIcon } from "@/components/icon.tsx"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SessionBar } from "@/layout/session-bar.tsx"
import { api, problemOf } from "@/lib/api.ts"
import { useApp, useRecords, useStudio } from "@/lib/queries.ts"
import { useSession } from "@/lib/session.ts"
import { cn } from "@/lib/utils"
import { RecordForm } from "@/metadata/record-form.tsx"
import { RecordCollection } from "@/metadata/record-views.tsx"
import { Json } from "@/xray/json.tsx"
import { addField, ADDABLE_TYPES, toggleColumn, TYPE_LABELS } from "./draft.ts"
import { FieldEditor } from "./field-editor.tsx"

export function StudioIndex() {
  const app = useApp()
  const objects = app.data?.navigation.flatMap((item) => ("object" in item.target ? [{ ...item, object: item.target.object }] : [])) ?? []
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <SessionBar showVersion={false} />
      <header className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-bold">Studio</h1>
        <p className="text-muted-foreground">Change what the product stores and how it looks, without a deploy. Pick an object to edit, or create one and watch it appear in the menu.</p>
      </header>
      {app.isError && <ProblemNote error={app.error} />}
      {app.data && !app.data.canCustomise ? <NoAccess role={app.data.role.label} /> : (
        <>
          <ul className="divide-y rounded-lg border bg-card">
            {objects.map((item) => (
              <li key={item.id}>
                <Link to={`/studio/${item.object}`} className="flex items-center gap-3 px-4 py-3.5 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50">
                  <NamedIcon name={item.icon} className="size-5" /><span className="font-semibold">{item.label}</span><code className="ml-auto font-mono text-sm text-muted-foreground">{item.object}</code>
                </Link>
              </li>
            ))}
          </ul>
          <NewObjectDialog />
        </>
      )}
    </main>
  )
}

const NoAccess = ({ role }: { role: string }) => (
  <div className="rounded-lg border bg-card p-6 text-sm"><p className="font-semibold">{role} can't change the data model</p><p className="text-muted-foreground">Use "Signed in as" above to switch to the first role in the list.</p></div>
)

function NewObjectDialog() {
  const navigate = useNavigate()
  const queries = useQueryClient()
  const [label, setLabel] = useState("")
  const [plural, setPlural] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const labelPlural = plural ?? (label ? `${label}s` : "")

  const create = async (event: FormEvent) => {
    event.preventDefault()
    if (!label.trim()) return setErrors({ label: "Enter a name" })
    try {
      const { apiName } = await api("/studio/objects", { method: "POST", body: { label, labelPlural, description: "" }, schema: z.object({ apiName: z.string() }) })
      await queries.invalidateQueries({ queryKey: ["app"] })
      void navigate(`/studio/${apiName}`)
    } catch (error) {
      const problem = problemOf(error)
      setErrors(problem.fieldErrors ?? { label: problem.title })
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild><Button><Plus data-icon="inline-start" /> New object</Button></DialogTrigger>
      <DialogContent>
        <form onSubmit={create} className="space-y-4" noValidate>
          <DialogHeader><DialogTitle>New object</DialogTitle><DialogDescription>It gets a form, a list and an API as soon as you create it.</DialogDescription></DialogHeader>
          <Field data-invalid={Boolean(errors.label)}><FieldLabel htmlFor="object-label">Name of one</FieldLabel><Input id="object-label" value={label} maxLength={40} aria-invalid={Boolean(errors.label)} onChange={(event) => { setLabel(event.target.value); setErrors({}) }} />{errors.label && <FieldError>{errors.label}</FieldError>}</Field>
          <Field><FieldLabel htmlFor="object-plural">Name of many</FieldLabel><Input id="object-plural" value={labelPlural} maxLength={40} onChange={(event) => setPlural(event.target.value)} /></Field>
          <DialogFooter><Button type="submit">Create object</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function StudioObjectPage() {
  const { object = "" } = useParams()
  const session = useSession()
  const app = useApp()
  const state = useStudio(object)
  const latest = state.data?.versions[0]?.version

  return (
    <main className="mx-auto max-w-[90rem] space-y-5 px-4 py-5">
      <SessionBar showVersion={false} />
      {app.data && !app.data.canCustomise ? <NoAccess role={app.data.role.label} /> : state.isError ? <ProblemNote error={state.error} onRetry={() => void state.refetch()} /> : !state.data ? <LoadingLines rows={8} /> : (
        // A new version means the draft's starting point moved, so begin again from it.
        <Editor key={`${session.tenant}/${object}/${latest}`} state={state.data} object={object} />
      )}
    </main>
  )
}

function Editor({ state, object }: { state: StudioState; object: string }) {
  const queries = useQueryClient()
  const [draft, setDraft] = useState<ObjectBundle>(state.draft ?? state.live)
  const [selected, setSelected] = useState<string | null>(null)
  const [check, setCheck] = useState<CheckResult | null>(null)
  const [saveError, setSaveError] = useState<unknown>(null)
  const sent = useRef(JSON.stringify(state.draft ?? state.live))
  const liveVersion = state.versions[0]!.version
  const published = new Set(state.live.object.fields.map((field) => field.apiName))
  const field = draft.object.fields.find((candidate) => candidate.apiName === selected)
  const changed = JSON.stringify(draft) !== JSON.stringify(state.live)

  // Save a moment after the last keystroke. The reply says what publishing would do.
  useEffect(() => {
    const text = JSON.stringify(draft)
    if (text === sent.current && (check || !changed)) return
    const timer = setTimeout(async () => {
      try {
        const result = await api(`/studio/objects/${object}/draft`, { method: "PUT", body: draft, schema: checkResultSchema })
        sent.current = text
        setCheck(result)
        setSaveError(null)
      } catch (error) {
        setCheck(null)
        setSaveError(error)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [draft, object, check, changed])

  const edit = (next: ObjectBundle, select?: string | null) => {
    setDraft(next)
    setCheck(null)
    if (select !== undefined) setSelected(select)
  }
  const add = (type: FieldType) => {
    const { bundle, apiName } = addField(draft, type, state.objects.map((candidate) => candidate.apiName))
    edit(bundle, apiName)
  }
  const discard = async () => {
    await api(`/studio/objects/${object}/draft`, { method: "DELETE" })
    sent.current = JSON.stringify(state.live)
    setDraft(state.live)
    setCheck(null)
    setSaveError(null)
    setSelected(null)
  }
  const refreshAll = () => Promise.all(["studio", "app", "metadata", "records", "screen", "storage"].map((group) => queries.invalidateQueries({ queryKey: [group] })))

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold">{draft.object.labelPlural}</h1>
          <p className="text-sm text-muted-foreground">Version {liveVersion} is live.{changed && " You have unpublished changes."}</p>
        </div>
        <Button variant="ghost" asChild><Link to={`/product/o/${object}`}>Open in product</Link></Button>
        {changed && <Button variant="outline" onClick={() => void discard()}>Discard changes</Button>}
        <PublishDialog object={object} basedOn={liveVersion} check={changed ? check : null} onPublished={refreshAll} />
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
        <Tabs defaultValue="fields" className="min-w-0">
          <TabsList><TabsTrigger value="fields">Fields</TabsTrigger><TabsTrigger value="views">Lists</TabsTrigger><TabsTrigger value="history">History</TabsTrigger></TabsList>
          <TabsContent value="fields">
            <div className="grid rounded-lg border bg-card sm:grid-cols-[13rem_minmax(0,1fr)]">
              <div className="border-b p-2 sm:border-r sm:border-b-0">
                {draft.layout.sections.map((section) => (
                  <section key={section.id} className="mb-2">
                    <h2 className="px-2 py-1 font-sans text-xs text-muted-foreground">{section.title}</h2>
                    <ul>
                      {section.items.map((item) => {
                        const entry = draft.object.fields.find((candidate) => candidate.apiName === item.field)
                        return entry && (
                          <li key={item.field}>
                            <button type="button" aria-pressed={selected === item.field} onClick={() => setSelected(item.field)} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-secondary aria-pressed:font-semibold">
                              <span className="truncate">{entry.label || "Untitled field"}</span>
                              {!published.has(item.field) && <Badge variant="outline">New</Badge>}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                ))}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="w-full"><Plus data-icon="inline-start" /> Add field</Button></DropdownMenuTrigger>
                  <DropdownMenuContent>{ADDABLE_TYPES.map((type) => <DropdownMenuItem key={type} onSelect={() => add(type)}>{TYPE_LABELS[type]}</DropdownMenuItem>)}</DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="p-4">
                {field ? <FieldEditor draft={draft} field={field} state={state} isNew={!published.has(field.apiName)} onChange={edit} /> : <p className="py-10 text-center text-sm text-balance text-muted-foreground">Choose a field to edit it, or add a new one.</p>}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="views"><ViewsEditor draft={draft} onChange={edit} /></TabsContent>
          <TabsContent value="history"><History state={state} object={object} onRolledBack={refreshAll} /></TabsContent>
        </Tabs>

        <div className="min-w-0 space-y-4 lg:sticky lg:top-20">
          {saveError !== null && <ProblemNote error={saveError} />}
          {changed && check && <ChangeList changes={check.changes} />}
          <Preview draft={draft} />
        </div>
      </div>
    </>
  )
}

const severityIcon: Record<Severity, React.ReactNode> = {
  safe: <Check className="text-tone-good" />, warning: <TriangleAlert className="text-tone-warn" />, blocked: <CircleSlash className="text-destructive" />,
}
const severityLabel: Record<Severity, string> = { safe: "Safe", warning: "Check first", blocked: "Blocked" }

function ChangeList({ changes, className }: { changes: Change[]; className?: string }) {
  return (
    <ul className={cn("divide-y rounded-lg border bg-card text-sm", className)} aria-label="What publishing would change">
      {changes.map((change, i) => (
        <li key={i} className="flex gap-3 px-4 py-2.5 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0">
          {severityIcon[change.severity]}
          <div><p className="font-semibold"><span className="sr-only">{severityLabel[change.severity]}: </span>{change.title}</p><p className="text-muted-foreground">{change.detail}</p></div>
        </li>
      ))}
    </ul>
  )
}

function PublishDialog({ object, basedOn, check, onPublished }: { object: string; basedOn: number; check: CheckResult | null; onPublished: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState("")
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const publish = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { version } = await api(`/studio/objects/${object}/publish`, { method: "POST", body: { note: note || "No note", basedOn }, schema: versionSummarySchema })
      setOpen(false)
      toast.success(`Version ${version} is live`)
      await onPublished()
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button disabled={!check || check.changes.length === 0}>Review and publish</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={publish} className="space-y-4">
          <DialogHeader><DialogTitle>Publish version {basedOn + 1}?</DialogTitle><DialogDescription>Everyone using the product sees this straight away. You can roll back from History.</DialogDescription></DialogHeader>
          {check && <ChangeList changes={check.changes} />}
          <Field><FieldLabel htmlFor="publish-note">What changed, for the history</FieldLabel><Input id="publish-note" value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} /></Field>
          {error !== null && <ProblemNote error={error} />}
          <DialogFooter><Button type="submit" disabled={busy || !check?.canPublish}>{check?.canPublish === false ? "Fix blocked changes first" : `Publish version ${basedOn + 1}`}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ViewsEditor({ draft, onChange }: { draft: ObjectBundle; onChange: (draft: ObjectBundle) => void }) {
  return (
    <div className="divide-y rounded-lg border bg-card">
      {draft.views.map((view) => (
        <fieldset key={view.id} className="p-4">
          <legend className="float-left mb-3 w-full font-semibold">{view.label} <span className="font-normal text-muted-foreground">({view.type})</span></legend>
          <div className="clear-both grid gap-2 sm:grid-cols-2">
            {draft.object.fields.map((field) => (
              <div key={field.apiName} className="flex items-center gap-2 text-sm">
                <Checkbox id={`${view.id}-${field.apiName}`} checked={view.columns.includes(field.apiName)} onCheckedChange={() => onChange(toggleColumn(draft, view.id, field.apiName))} />
                <label htmlFor={`${view.id}-${field.apiName}`}>{field.label}</label>
              </div>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  )
}

function History({ state, object, onRolledBack }: { state: StudioState; object: string; onRolledBack: () => Promise<unknown> }) {
  const rollback = async (version: number) => {
    try {
      const result = await api(`/studio/objects/${object}/rollback`, { method: "POST", body: { version }, schema: versionSummarySchema })
      toast.success(`Version ${result.version} is live, with the contents of version ${version}`)
      await onRolledBack()
    } catch (error) {
      const { title, detail } = problemOf(error)
      toast.error(title, { description: detail })
    }
  }
  return (
    <ol className="divide-y rounded-lg border bg-card text-sm">
      {state.versions.map((version) => (
        <li key={version.version} className="space-y-2 p-4">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">Version {version.version}</h2>
            {version.live && <Badge>Live</Badge>}
            {!version.live && <Button size="sm" variant="outline" className="ml-auto" onClick={() => void rollback(version.version)}>Roll back to this</Button>}
          </div>
          <p>{version.note}</p>
          <p className="text-muted-foreground">{version.role}, <time dateTime={version.at}>{new Date(version.at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</time></p>
          {version.changes.length > 0 && <ul className="list-disc pl-5 text-muted-foreground">{version.changes.map((change, i) => <li key={i}>{change.title}</li>)}</ul>}
        </li>
      ))}
    </ol>
  )
}

/** Draws the unpublished draft with exactly the same components the product uses. */
function Preview({ draft }: { draft: ObjectBundle }) {
  const records = useRecords(draft.object.apiName, { limit: "5" })
  const metadata: MetadataResponse = { ...draft, version: 0, readOnlyFields: [], permissions: { create: true, edit: true, delete: true, customise: true } }
  const view = draft.views[0]!
  return (
    <Tabs defaultValue="form">
      <div className="flex items-center justify-between"><h2 className="font-semibold">Preview</h2><TabsList><TabsTrigger value="form">Form</TabsTrigger><TabsTrigger value="list">List</TabsTrigger><TabsTrigger value="json">Schema</TabsTrigger></TabsList></div>
      <div className="max-h-[70vh] overflow-auto rounded-lg border border-dashed border-input bg-card">
        <TabsContent value="form" className="p-5"><RecordForm metadata={metadata} previewOnly /></TabsContent>
        <TabsContent value="list">
          {records.data?.records.length ? <RecordCollection metadata={metadata} view={view} records={records.data.records} link={(_record, children) => <span className="font-semibold">{children}</span>} /> : <p className="p-5 text-sm text-muted-foreground">No records yet, so there is nothing to list.</p>}
        </TabsContent>
        <TabsContent value="json" className="p-5"><Json value={draft} maxLines={400} /></TabsContent>
      </div>
    </Tabs>
  )
}
