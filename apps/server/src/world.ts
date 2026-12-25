import { objectBundleSchema } from "@overprint/contract"
import { SYSTEM_ROLE } from "./metadata/access.ts"
import { compareBundles } from "./metadata/changes.ts"
import { MetadataRegistry } from "./metadata/registry.ts"
import { EventBus } from "./platform/events.ts"
import type { Session } from "./platform/session.ts"
import { FlexStore } from "./records/flex-store.ts"
import { RecordService } from "./records/records.ts"
import { kestrel } from "./seed/kestrel.ts"
import { marigold } from "./seed/marigold.ts"
import type { TenantSeed } from "./seed/types.ts"

/** All state in one place, so tests and the reset button can start from a clean copy. */
export interface World {
  seeds: TenantSeed[]
  metadata: MetadataRegistry
  store: FlexStore
  records: RecordService
}

export function createWorld(events: EventBus): World {
  const seeds = [kestrel, marigold]
  const metadata = new MetadataRegistry()
  const store = new FlexStore()
  const records = new RecordService(metadata, store, events)

  for (const { tenant, bundles, records: data } of seeds) {
    const system: Session = {
      tenant,
      role: SYSTEM_ROLE,
      clientVersion: "2026-10-01",
      device: "seed",
    }
    // Seeds go through the same parser and checks as anything published in Studio.
    for (const input of bundles) {
      const bundle = objectBundleSchema.parse(input)
      const problems = compareBundles(null, bundle, { org: tenant.id, registry: metadata, count: () => 0 }).filter((change) => change.severity !== "safe")
      if (problems.length > 0) throw new Error(`Seed ${tenant.id}/${bundle.object.apiName}: ${problems.map((p) => `${p.title}. ${p.detail}`).join(" ")}`)
      metadata.publish(tenant.id, bundle, { role: "System", note: "First version", changes: [] })
      const { apiName } = bundle.object
      for (const { id, ...values } of data[apiName] ?? []) records.seed(system, apiName, id, values)
    }
  }
  return { seeds, metadata, store, records }
}
