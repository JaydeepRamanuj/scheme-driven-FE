import { CLIENT_VERSIONS, CURRENT_VERSION, type ClientVersion } from "@overprint/contract"
import type { Role, Tenant } from "../seed/types.ts"

/** Everything the server knows about who is asking. Every read and write takes one. */
export interface Session {
  tenant: Tenant
  role: Role
  clientVersion: ClientVersion
  /** A stable id per browser, used to assign experiment variants. */
  device: string
}

/**
 * Picks the newest version that is not newer than what the client asked for.
 * No header means "current", which keeps curl and the course examples simple.
 */
export const readVersion = (header: string | undefined): ClientVersion => {
  if (!header) return CURRENT_VERSION
  return CLIENT_VERSIONS.findLast((version) => version <= header) ?? CLIENT_VERSIONS[0]
}
