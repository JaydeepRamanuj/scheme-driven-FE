import { CLIENT_VERSIONS, type ClientVersion } from "@overprint/contract"
import { useQueryClient } from "@tanstack/react-query"
import { RotateCcw } from "lucide-react"
import { useId, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api.ts"
import { useApp } from "@/lib/queries.ts"
import { becomeSomeoneElse, switchRole, switchTenant, switchVersion, useSession } from "@/lib/session.ts"

function Control({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className="grid gap-1"><label htmlFor={id} className="text-xs text-muted-foreground">{label}</label>{children(id)}</div>
}

const versionLabel: Record<ClientVersion, string> = { "2026-10-01": "October 2026 (newest)", "2026-06-01": "June 2026", "2026-03-01": "March 2026 (oldest)" }

/** The test bench around the product. None of these controls are part of the product itself. */
export function SessionBar({ experiments, showVersion = true }: { experiments?: Record<string, string> | undefined; showVersion?: boolean }) {
  const session = useSession()
  const app = useApp()
  const navigate = useNavigate()
  const queries = useQueryClient()
  const variant = experiments && Object.values(experiments)[0]

  const reset = async () => {
    await api("/lab/reset", { method: "POST" })
    await queries.invalidateQueries()
    toast("The server is back to its starting data")
  }

  return (
    <section aria-label="Try the product as someone else" className="flex flex-wrap items-end gap-x-4 gap-y-3">
      <Control label="Business">
        {(id) => (
          <Select value={session.tenant} onValueChange={(tenant) => { switchTenant(tenant); void navigate("/product") }}>
            <SelectTrigger id={id} size="sm" className="min-w-40 bg-card"><SelectValue /></SelectTrigger>
            <SelectContent position="popper">{app.data?.availableTenants.map((tenant) => <SelectItem key={tenant.id} value={tenant.id}>{tenant.name}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </Control>
      <Control label="Signed in as">
        {(id) => (
          <Select value={app.data?.role.id ?? ""} onValueChange={switchRole}>
            <SelectTrigger id={id} size="sm" className="min-w-40 bg-card"><SelectValue placeholder="Loading…" /></SelectTrigger>
            <SelectContent position="popper">{app.data?.availableRoles.map((role) => <SelectItem key={role.id} value={role.id}>{role.label}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </Control>
      {showVersion && (
        <Control label="App build">
          {(id) => (
            <Select value={session.clientVersion} onValueChange={(version) => switchVersion(version as ClientVersion)}>
              <SelectTrigger id={id} size="sm" className="min-w-44 bg-card"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">{CLIENT_VERSIONS.toReversed().map((version) => <SelectItem key={version} value={version}>{versionLabel[version]}</SelectItem>)}</SelectContent>
            </Select>
          )}
        </Control>
      )}
      {variant && (
        <Control label="Experiment group">
          {(id) => <Button id={id} size="sm" variant="outline" onClick={becomeSomeoneElse} title="Become a different visitor. You may land in the other group.">{variant.replace("-", " ")}<RotateCcw data-icon="inline-end" /></Button>}
        </Control>
      )}
      <Button size="sm" variant="ghost" className="ml-auto" onClick={() => void reset()}>Reset server data</Button>
    </section>
  )
}
