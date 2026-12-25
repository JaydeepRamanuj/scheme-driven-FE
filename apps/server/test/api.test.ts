import { metadataResponseSchema, recordPageSchema, screenResponseSchema, sectionDataSchemas, type MetadataResponse, type SectionType, type StudioState } from "@overprint/contract"
import { beforeEach, describe, expect, it } from "vitest"
import { createApp } from "../src/app.ts"
import { EventBus } from "../src/platform/events.ts"
import { createWorld } from "../src/world.ts"

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp()
})

type Headers = Record<string, string>
const call = async (path: string, init: { method?: string; body?: unknown; headers?: Headers } = {}) => {
  const response = await app.request(`/api${path}`, {
    method: init.method ?? "GET",
    headers: { "Content-Type": "application/json", ...init.headers },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  })
  const text = await response.text()
  return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null }
}
const as = (role: string, tenant = "kestrel"): Headers => ({ "X-Tenant": tenant, "X-Role": role })

describe("records", () => {
  it("serves unrelated objects through the same routes", async () => {
    for (const [tenant, role, object] of [["kestrel", "operations", "shipment"], ["marigold", "manager", "patient"]] as const) {
      const { body } = await call(`/objects/${object}/records`, { headers: as(role, tenant) })
      expect(recordPageSchema.parse(body).total).toBeGreaterThan(5)
    }
  })

  it("keeps tenants apart", async () => {
    expect((await call("/objects/patient/records", { headers: as("operations") })).status).toBe(404)
  })

  it("sends stored values and readable text together", async () => {
    const { body } = await call("/objects/shipment/records/shp_2041")
    expect(body.record.fields.price).toEqual({ value: 1450, display: "€1,450" })
    expect(body.record.fields.carrier).toEqual({ value: "car_nord", display: "Nordkap Rail & Road" })
  })

  it("calculates formulas when reading", async () => {
    await call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { price: 2000, cost: 1000 } } })
    const { body } = await call("/objects/shipment/records/shp_2041")
    expect(body.record.fields.margin).toEqual({ value: 50, display: "50%" })
  })

  it("enforces the same conditional rules as the form", async () => {
    const { status, body } = await call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { status: "delayed" } } })
    expect(status).toBe(422)
    expect(body.fieldErrors).toEqual({ delayReason: "Delay reason is required" })
  })

  it("rejects bad references, duplicates and cross-field mistakes", async () => {
    const { body } = await call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { carrier: "ghost", reference: "KF-2042", dueOn: "2001-01-01" } } })
    expect(Object.keys(body.fieldErrors).sort()).toEqual(["carrier", "dueOn", "reference"])
  })

  it("catches edits based on an old revision", async () => {
    const save = (weight: number) => call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { weight }, revision: 1 } })
    expect((await save(10)).status).toBe(200)
    expect((await save(20)).status).toBe(409)
  })

  it("won't delete a record others point to", async () => {
    const { status, body } = await call("/objects/carrier/records/car_nord", { method: "DELETE" })
    expect(status).toBe(409)
    expect(body.detail).toMatch(/4 other records/)
  })

  it("pages without repeating or skipping", async () => {
    const seen: string[] = []
    let cursor = ""
    do {
      const { body } = await call(`/objects/shipment/records?limit=7&cursor=${cursor}`)
      seen.push(...body.records.map((record: { id: string }) => record.id))
      cursor = body.nextCursor ?? ""
    } while (cursor)
    expect(seen).toHaveLength(18)
    expect(new Set(seen).size).toBe(18)
  })
})

describe("permissions", () => {
  it("removes hidden fields from metadata, records and history", async () => {
    await call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { cost: 1 } } })
    const metadata = await call("/metadata/shipment", { headers: as("dispatcher") })
    const list = await call("/objects/shipment/records?limit=100", { headers: as("dispatcher") })
    const detail = await call("/objects/shipment/records/shp_2041", { headers: as("dispatcher") })
    for (const { body } of [metadata, list, detail]) expect(JSON.stringify(body)).not.toMatch(/"(cost|margin)"|Margin|Cost/)
    metadataResponseSchema.parse(metadata.body)
  })

  it("refuses to write, sort or filter by hidden fields", async () => {
    const headers = as("dispatcher")
    expect((await call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { cost: 1 } }, headers })).status).toBe(422)
    expect((await call("/objects/shipment/records?sort=cost", { headers })).status).toBe(400)
    const filter = encodeURIComponent(JSON.stringify({ op: "gt", args: [{ var: "cost" }, 1000] }))
    expect((await call(`/objects/shipment/records?filter=${filter}`, { headers })).status).toBe(400)
  })

  it("stops read-only roles from writing", async () => {
    expect((await call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { weight: 1 } }, headers: as("finance") })).status).toBe(403)
    expect((await call("/commands/shipment.deliver", { method: "POST", body: { id: "shp_2041" }, headers: as("finance") })).status).toBe(403)
  })
})

describe("references", () => {
  it("doesn't name a linked record the caller may not read", () => {
    const world = createWorld(new EventBus())
    const { tenant } = world.seeds[0]!
    const role = { id: "guest", label: "Guest", description: "", customise: false, objects: { "*": "none" as const, shipment: "read" as const } }
    const { records } = world.records.query({ tenant, role, clientVersion: "2026-10-01", device: "x" }, "shipment", { limit: 1 })
    expect(records[0]!.fields.carrier!.display).toBe("Not visible to you")
  })
})

describe("caching", () => {
  it("answers 304 until something changes", async () => {
    const first = await call("/metadata/shipment")
    const headers = { "If-None-Match": first.headers.get("ETag")! }
    expect((await call("/metadata/shipment", { headers })).status).toBe(304)
    expect((await call("/metadata/shipment", { headers: { ...headers, ...as("dispatcher") } })).status).toBe(200)
    expect(first.headers.get("Vary")).toContain("X-Role")
  })
})

describe("screens", () => {
  it.each([["kestrel", "operations"], ["kestrel", "dispatcher"], ["kestrel", "finance"], ["marigold", "manager"], ["marigold", "clinician"], ["marigold", "reception"]])("builds a valid home for %s %s", async (tenant, role) => {
    const { body } = await call("/screens/home", { headers: as(role, tenant) })
    const screen = screenResponseSchema.parse(body)
    expect(screen.meta.trace.filter((entry) => entry.status === "failed")).toEqual([])
    for (const section of screen.sections) sectionDataSchemas[section.type as SectionType].parse(section.data)
  })

  it("loses one section, not the screen, when a section fails", async () => {
    const { status, body } = await call("/screens/home", { headers: { "X-Fail-Section": "activity" } })
    expect(status).toBe(200)
    expect(body.sections.map((section: { id: string }) => section.id)).toEqual(expect.arrayContaining(["numbers", "attention"]))
    expect(body.meta.trace).toContainEqual(expect.objectContaining({ section: "activity", status: "failed" }))
  })

  it("rewrites the response for older clients", async () => {
    const at = async (version: string) => (await call("/screens/home", { headers: { "X-Client-Version": version } })).body
    const section = (screen: { sections: { id: string; type: string; data: any }[] }, id: string) => screen.sections.find((entry) => entry.id === id)!

    expect(section(await at("2026-10-01"), "depots").type).toBe("capacity")
    expect(section(await at("2026-06-01"), "depots").type).toBe("statRow")
    expect(section(await at("2026-06-01"), "numbers").data.items[0]).toHaveProperty("display")
    const oldest = await at("2026-03-01")
    expect(Object.keys(section(oldest, "numbers").data.items[0]).sort()).toEqual(["id", "number", "title"])
    // The fallback is written in today's format, so it has to be walked back as well.
    expect(Object.keys(section(oldest, "depots").data.items[0]).sort()).toEqual(["id", "number", "title"])
  })

  it("keeps one device in one variant and splits devices roughly evenly", async () => {
    const variant = async (device: string) => (await call("/screens/home", { headers: { "X-Device": device } })).body.meta.experiments["home-lead"]
    expect(await variant("a")).toBe(await variant("a"))
    const all = await Promise.all(Array.from({ length: 200 }, (_, i) => variant(`device-${i}`)))
    const first = all.filter((name) => name === "numbers-first").length
    expect(first).toBeGreaterThan(70)
    expect(first).toBeLessThan(130)
  })
})

describe("commands", () => {
  it("runs, replies with effects, and changes which buttons are offered", async () => {
    const { body } = await call("/commands/shipment.deliver", { method: "POST", body: { id: "shp_2041" } })
    expect(body.effects.map((effect: { type: string }) => effect.type)).toEqual(["showMessage", "refresh"])
    expect((await call("/objects/shipment/records/shp_2041")).body.buttons).toEqual([])
  })
  it("doesn't expose commands of another tenant or built-in names", async () => {
    expect((await call("/commands/appointment.checkIn", { method: "POST", body: { id: "app_310" } })).status).toBe(404)
    expect((await call("/commands/toString", { method: "POST", body: {} })).status).toBe(404)
  })
})

describe("studio", () => {
  const state = async () => (await call("/studio/objects/shipment")).body as StudioState
  const save = (draft: unknown) => call("/studio/objects/shipment/draft", { method: "PUT", body: draft })
  const publish = (basedOn: number) => call("/studio/objects/shipment/publish", { method: "POST", body: { note: "test", basedOn } })

  it("is closed to roles that can't customise", async () => {
    expect((await call("/studio/objects/shipment", { headers: as("dispatcher") })).status).toBe(403)
  })

  it("adds a field to the API, form and records without a restart", async () => {
    const draft = structuredClone((await state()).live)
    draft.object.fields.push({ apiName: "insured", label: "Insured", type: "boolean" })
    draft.layout.sections[0]!.items.push({ field: "insured", span: 1 })
    expect((await save(draft)).body.canPublish).toBe(true)
    expect(((await call("/metadata/shipment")).body as MetadataResponse).object.fields.some((field) => field.apiName === "insured")).toBe(false)
    expect((await publish(1)).status).toBe(201)

    expect((await call("/objects/shipment/records/shp_2041", { method: "PATCH", body: { values: { insured: true } } })).body.fields.insured).toEqual({ value: true, display: "Yes" })
  })

  it("brings values back after removing a field and rolling back", async () => {
    const draft = structuredClone((await state()).live)
    draft.object.fields = draft.object.fields.filter((field) => field.apiName !== "weight")
    for (const section of draft.layout.sections) section.items = section.items.filter((item) => item.field !== "weight")
    for (const view of draft.views) view.columns = view.columns.filter((column) => column !== "weight")
    const { body } = await save(draft)
    expect(body.changes).toContainEqual(expect.objectContaining({ severity: "warning", field: "weight", detail: expect.stringContaining("18 existing records") }))
    await publish(1)
    expect((await call("/objects/shipment/records/shp_2041")).body.record.fields.weight).toBeUndefined()

    await call("/studio/objects/shipment/rollback", { method: "POST", body: { version: 1 } })
    expect((await call("/objects/shipment/records/shp_2041")).body.record.fields.weight.value).toBe(840)
    expect((await state()).versions.map((version) => version.version)).toEqual([3, 2, 1])
  })

  it("blocks type changes and dangling references", async () => {
    const draft = structuredClone((await state()).live)
    draft.object.fields = draft.object.fields.map((field) => (field.apiName === "weight" ? { apiName: "weight", label: "Weight", type: "text" } : field)).filter((field) => field.apiName !== "dueOn")
    const { body } = await save(draft)
    expect(body.canPublish).toBe(false)
    expect(body.changes.filter((change: { severity: string }) => change.severity === "blocked").length).toBeGreaterThan(2)
    expect((await publish(1)).status).toBe(422)
  })

  it("refuses to publish over someone else's version", async () => {
    const draft = structuredClone((await state()).live)
    draft.object.description = "Changed"
    draft.layout.sections[0]!.title = "Changed"
    await save(draft)
    await publish(1)
    await save(draft)
    expect((await publish(1)).status).toBe(409)
  })

  it("creates a whole working object", async () => {
    const { body } = await call("/studio/objects", { method: "POST", body: { label: "Service visit", labelPlural: "Service visits", description: "" } })
    expect(body.apiName).toBe("serviceVisit")
    expect((await call("/objects/serviceVisit/records", { method: "POST", body: { values: { name: "First" } } })).status).toBe(201)
    expect((await call("/app")).body.navigation.map((item: { label: string }) => item.label)).toContain("Service visits")
  })
})
