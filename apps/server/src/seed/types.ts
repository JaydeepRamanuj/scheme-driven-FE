import type { objectBundleSchema, RawValues, ScreenButton } from "@overprint/contract"
import type { z } from "zod"
import type { ScreenDefinition } from "../screens/definition.ts"

export type AccessLevel = "none" | "read" | "write" | "full"

export interface Role {
  id: string
  label: string
  description: string
  /** May open Studio and publish definitions. */
  customise: boolean
  /** Object permissions. "*" covers objects not listed, including ones created later. */
  objects: Record<string, AccessLevel> & { "*": AccessLevel }
}

export interface Tenant {
  id: string
  name: string
  industry: string
  initials: string
  locale: string
  roles: Role[]
}

export interface TenantSeed {
  tenant: Tenant
  bundles: z.input<typeof objectBundleSchema>[]
  records: Record<string, ({ id: string } & RawValues)[]>
  screens: ScreenDefinition[]
  /** Menu order. Objects not listed, such as new ones, come after. */
  menu: string[]
}

export type { ScreenButton }
