import type { ListView } from "@overprint/contract"
import { Plus, Search } from "lucide-react"
import { useDeferredValue, useState, type ReactNode } from "react"
import { Link, NavLink, Outlet, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { NamedIcon } from "@/components/icon.tsx"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api, problemOf } from "@/lib/api.ts"
import { useApp, useMetadata, useRecord, useRecords, useScreen } from "@/lib/queries.ts"
import { useSession } from "@/lib/session.ts"
import { cn } from "@/lib/utils"
import { SessionBar } from "@/layout/session-bar.tsx"
import { RecordCollection, RecordDetails, type Sort } from "@/metadata/record-views.tsx"
import { ScreenView } from "@/sdui/screen-view.tsx"
import { registryFor } from "@/sdui/section-registry.ts"
import { ActionProvider, urlFor, useAction } from "@/sdui/use-actions.tsx"
import { Ink } from "@/xray/ink.tsx"

const textLink = "rounded-sm underline decoration-input underline-offset-4 outline-none hover:decoration-current focus-visible:ring-3 focus-visible:ring-ring/50"

/** The product's frame. Its name, roles and menu all come from GET /api/app. */
export function ProductShell() {
  const app = useApp()
  const [experiments, setExperiments] = useState<Record<string, string>>()

  return (
    <ActionProvider>
      <div className="mx-auto max-w-[90rem] space-y-4 px-4 py-5">
        <SessionBar experiments={experiments} />
        {app.isError ? <ProblemNote error={app.error} onRetry={() => void app.refetch()} /> : (
          <div className="overflow-clip rounded-xl border border-input bg-background shadow-[0_1px_0_var(--border),0_20px_50px_-30px_rgb(20_20_60/0.35)] md:grid md:min-h-[42rem] md:grid-cols-[13rem_minmax(0,1fr)]">
            <aside className="border-b bg-card md:border-r md:border-b-0">
              <p className="flex items-center gap-2.5 px-4 py-4 font-heading font-bold">
                <span className="grid size-8 place-items-center rounded-md bg-foreground text-xs text-background">{app.data?.tenant.initials}</span>
                <Ink kind="data" from="app.tenant.name">{app.data?.tenant.name ?? "Loading…"}</Ink>
              </p>
              <nav aria-label="Product" className="flex gap-0.5 overflow-x-auto px-2 pb-2 md:flex-col">
                {app.data?.navigation.map((item) => (
                  <NavLink key={item.id} to={urlFor(item.target)} end={"screen" in item.target} className={({ isActive }) => cn("flex shrink-0 items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50", isActive && "bg-secondary font-semibold")}>
                    <NamedIcon name={item.icon} className="size-4 text-muted-foreground" />
                    <Ink kind="schema" from={`app.navigation[${item.id}].label`}>{item.label}</Ink>
                  </NavLink>
                ))}
              </nav>
            </aside>
            <main className="min-w-0 p-4 sm:p-6"><Outlet context={setExperiments} /></main>
          </div>
        )}
      </div>
    </ActionProvider>
  )
}

function PageHeading({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{title}</h1>{subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function ScreenPage() {
  const { screen: id = "home" } = useParams()
  const { clientVersion } = useSession()
  const screen = useScreen(id)
  const setExperiments = useOutletContext<(value: Record<string, string>) => void>()
  const experiments = screen.data?.meta.experiments
  const [reported, setReported] = useState(experiments)
  if (experiments && experiments !== reported) {
    setReported(experiments)
    queueMicrotask(() => setExperiments(experiments))
  }

  if (screen.isError) return <ProblemNote error={screen.error} onRetry={() => void screen.refetch()} />
  if (!screen.data) return <LoadingLines rows={8} />
  return (
    <>
      <PageHeading title={<Ink kind="schema" from="screen.title">{screen.data.title}</Ink>} subtitle={screen.data.subtitle} />
      <ScreenView screen={screen.data} registry={registryFor(clientVersion)} />
    </>
  )
}

/** Remount when the object changes, so one object's search and sort don't leak into another. */
export function ObjectListRoute() {
  const { object = "" } = useParams()
  return <ObjectListPage key={object} object={object} />
}

function ObjectListPage({ object }: { object: string }) {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<Sort>()
  const [limit, setLimit] = useState(25)
  const q = useDeferredValue(search)
  const run = useAction()
  const metadata = useMetadata(object)
  const view = metadata.data?.views.find((candidate) => candidate.id === params.get("view")) ?? metadata.data?.views[0]
  const records = useRecords(object, { view: view?.id, q, sort: sort?.field, direction: sort?.direction, limit: String(view?.type === "board" ? 100 : limit) }, { enabled: Boolean(view) })

  if (metadata.isError) return <ProblemNote error={metadata.error} onRetry={() => void metadata.refetch()} />
  if (!metadata.data || !view) return <LoadingLines rows={8} />
  const { object: definition, permissions, views } = metadata.data
  const chooseView = (next: ListView["id"]) => { setSort(undefined); setParams({ view: next }, { replace: true }) }

  return (
    <>
      <PageHeading title={<Ink kind="schema" from="object.labelPlural">{definition.labelPlural}</Ink>} subtitle={definition.description}>
        {permissions.customise && <Button variant="outline" asChild><Link to={`/studio/${object}`}>Customise</Link></Button>}
        {permissions.create && <Button onClick={() => run({ type: "openForm", object })}><Plus data-icon="inline-start" /> New {definition.label.toLowerCase()}</Button>}
      </PageHeading>
      <Tabs value={view.id} onValueChange={chooseView} className="gap-0">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {views.length > 1 && (
          <div className="max-w-full overflow-x-auto">
            <TabsList>{views.map((candidate) => <TabsTrigger key={candidate.id} value={candidate.id}><Ink kind="schema" from={`views[${candidate.id}].label`}>{candidate.label}</Ink></TabsTrigger>)}</TabsList>
          </div>
        )}
        <InputGroup className="w-full bg-card sm:ml-auto sm:w-56">
          <InputGroupAddon><Search /></InputGroupAddon>
          <InputGroupInput aria-label={`Search ${definition.labelPlural.toLowerCase()}`} placeholder="Search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </InputGroup>
      </div>
      <TabsContent value={view.id} className="overflow-hidden rounded-lg border bg-card">
        {records.isError ? <ProblemNote error={records.error} onRetry={() => void records.refetch()} className="m-3" /> : !records.data ? <div className="p-3"><LoadingLines /></div> : records.data.records.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm">
            <p className="font-semibold">{q ? `Nothing matches "${q}"` : `No ${definition.labelPlural.toLowerCase()} here`}</p>
            <p className="text-muted-foreground">{q ? "Try fewer letters, or another view." : permissions.create ? `Create the first ${definition.label.toLowerCase()} to get started.` : "Try another view."}</p>
          </div>
        ) : (
          <RecordCollection metadata={metadata.data} view={view} records={records.data.records} sort={sort ?? view.sort} onSort={setSort} link={(record, children) => <Link to={urlFor({ object, recordId: record.id })} className={cn(textLink, "font-semibold")}>{children}</Link>} />
        )}
      </TabsContent>
      </Tabs>
      {records.data && records.data.records.length > 0 && (
        <p className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
          {records.data.records.length} of {records.data.total}
          {records.data.nextCursor && view.type !== "board" && limit < 100 && <Button variant="outline" size="sm" onClick={() => setLimit(limit + 25)}>Show more</Button>}
        </p>
      )}
    </>
  )
}

export function RecordPage() {
  const { object = "", id = "" } = useParams()
  const metadata = useMetadata(object)
  const detail = useRecord(object, id)
  const run = useAction()
  const navigate = useNavigate()
  const queries = useQueryClient()

  const error = metadata.error ?? detail.error
  if (error) return <ProblemNote error={error} />
  if (!metadata.data || !detail.data) return <LoadingLines rows={8} />
  const { object: definition, permissions } = metadata.data
  const { record, buttons, history } = detail.data

  const remove = async () => {
    try {
      await api(`/objects/${object}/records/${id}`, { method: "DELETE" })
      void navigate(urlFor({ object }))
      for (const group of ["records", "screen"]) void queries.invalidateQueries({ queryKey: [group], refetchType: "none" })
      toast.success(`${record.name} deleted`)
    } catch (failure) {
      const { title, detail: reason } = problemOf(failure)
      toast.error(title, { description: reason })
    }
  }

  return (
    <>
      <Link to={urlFor({ object })} className={cn(textLink, "text-sm text-muted-foreground")}>{definition.labelPlural}</Link>
      <PageHeading title={<Ink kind="data" from="record.name">{record.name}</Ink>}>
        {buttons.map((button) => <Button key={button.label} onClick={() => run(button.action)}><Ink kind="rule" from={`buttons › ${button.action.type === "runCommand" ? button.action.command : button.action.type}`}>{button.label}</Ink></Button>)}
        {permissions.edit && <Button variant="outline" onClick={() => run({ type: "openForm", object, recordId: id })}>Edit</Button>}
        {permissions.delete && (
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="outline">Delete</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>Delete {record.name}?</AlertDialogTitle><AlertDialogDescription>This can't be undone.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={() => void remove()}>Delete</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </PageHeading>
      <div className="rounded-lg border bg-card p-5">
        <RecordDetails metadata={metadata.data} record={record} referenceLink={(target, recordId, children) => <Link to={urlFor({ object: target, recordId })} className={textLink}>{children}</Link>} />
      </div>
      {history.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 font-semibold">History</h2>
          <ol className="space-y-2 text-sm">
            {history.map((entry) => (
              <li key={entry.id} className="flex flex-wrap gap-x-2">
                <time dateTime={entry.at} className="text-muted-foreground tabular-nums">{new Date(entry.at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</time>
                <span>{entry.role} {entry.changes.length === 0 ? `${entry.kind} this` : `changed ${entry.changes.map((change) => `${change.label} from ${change.from ?? "empty"} to ${change.to ?? "empty"}`).join(", ")}`}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  )
}
