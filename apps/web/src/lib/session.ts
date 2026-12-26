import { CURRENT_VERSION, type ClientVersion } from "@overprint/contract"
import { createStore } from "./store.ts"

/** Who the client says it is. Sent as headers with every request. */
export interface ClientSession {
  tenant: string
  /** Null means "the tenant's first role", decided by the server. */
  role: string | null
  /** Which build of the app we pretend to be. */
  clientVersion: ClientVersion
  device: string
}

const KEY = "overprint.session"
const fresh = (): ClientSession => ({ tenant: "kestrel", role: null, clientVersion: CURRENT_VERSION, device: crypto.randomUUID().slice(0, 8) })

function load(): ClientSession {
  try {
    return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }
  } catch {
    return fresh()
  }
}

export const sessionStore = createStore<ClientSession>(load())
sessionStore.subscribe(() => localStorage.setItem(KEY, JSON.stringify(sessionStore.get())))

export const useSession = () => sessionStore.use()
export const switchTenant = (tenant: string) => sessionStore.set((s) => ({ ...s, tenant, role: null }))
export const switchRole = (role: string) => sessionStore.set((s) => ({ ...s, role }))
export const switchVersion = (clientVersion: ClientVersion) => sessionStore.set((s) => ({ ...s, clientVersion }))
export const becomeSomeoneElse = () => sessionStore.set((s) => ({ ...s, device: crypto.randomUUID().slice(0, 8) }))
