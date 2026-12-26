import {
  appShellSchema, changeSchema, expressionSchema, lessonSchema, metadataResponseSchema, objectBundleSchema, recordPageSchema, screenResponseSchema,
  type AppShell, type RecordDetail, type StorageView,
} from "@overprint/contract"
import { Hono } from "hono"
import { streamSSE } from "hono/streaming"
import { z } from "zod"
import { buttonsFor, runCommand } from "./commands/commands.ts"
import { getLesson, listCompanies, listDecisions, listLessons, sources } from "./course/course.ts"
import { canReadObject, metadataFor } from "./metadata/access.ts"
import { conditionalJson } from "./platform/etag.ts"
import { EventBus, type LiveEvent } from "./platform/events.ts"
import { forbidden, notFound, ProblemError } from "./platform/problem.ts"
import { readVersion, type Session } from "./platform/session.ts"
import { composeScreen } from "./screens/compose.ts"
import { Studio } from "./studio/studio.ts"
import { createWorld } from "./world.ts"

type Env = { Variables: { session: Session } }

const rawValues = z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
const updateBody = z.object({ values: rawValues, revision: z.number().int().optional() })

/** Reads a JSON body and checks it. Anything unexpected becomes a 400, not a crash. */
async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await request.json().catch(() => undefined))
  if (!parsed.success) throw new ProblemError(400, "bad-request", "The request body isn't valid", { detail: parsed.error.issues[0]?.message ?? "Expected JSON" })
  return parsed.data
}

function readFilter(raw: string | undefined) {
  if (!raw) return undefined
  try {
    return expressionSchema.parse(JSON.parse(raw))
  } catch {
    throw new ProblemError(400, "bad-filter", "The filter isn't a valid expression")
  }
}

export interface AppOptions {
  /** Close event streams after this long. Hosts with a time limit need it, and browsers reconnect by themselves. */
  maxStreamMs?: number
}

export function createApp({ maxStreamMs = Infinity }: AppOptions = {}) {
  const events = new EventBus()
  let world = createWorld(events)
  let studio = new Studio(world, events)

  const app = new Hono<Env>().basePath("/api")

  app.onError((error, c) => {
    if (error instanceof ProblemError) {
      return c.body(JSON.stringify(error.problem), error.problem.status as 400, { "Content-Type": "application/problem+json" })
    }
    console.error(error)
    return c.body(JSON.stringify({ type: "server-error", title: "Something went wrong on our side", status: 500 }), 500, { "Content-Type": "application/problem+json" })
  })
  app.notFound((c) => c.body(JSON.stringify({ type: "not-found", title: "No such endpoint", status: 404 }), 404, { "Content-Type": "application/problem+json" }))

  // #region session-middleware
  // LEARNING ONLY: real systems take tenant and role from a verified token,
  // never from headers the caller can type. See decision 009.
  app.use(async (c, next) => {
    const tenant = world.seeds.find((seed) => seed.tenant.id === (c.req.header("X-Tenant") ?? "kestrel"))?.tenant
    if (!tenant) throw new ProblemError(400, "unknown-tenant", "Unknown tenant")
    const role = tenant.roles.find((candidate) => candidate.id === (c.req.header("X-Role") ?? tenant.roles[0]!.id))
    if (!role) throw new ProblemError(400, "unknown-role", `${tenant.name} has no such role`)
    c.set("session", { tenant, role, clientVersion: readVersion(c.req.header("X-Client-Version")), device: c.req.header("X-Device") ?? "anonymous" })
    await next()
  })
  // #endregion

  // ---- App shell -----------------------------------------------------------

  app.get("/app", (c) => {
    const { tenant, role } = c.var.session
    const strip = ({ id, label, description }: (typeof tenant.roles)[number]) => ({ id, label, description })
    const menu = world.seeds.find((seed) => seed.tenant.id === tenant.id)!.menu
    const place = (object: string) => (menu.includes(object) ? menu.indexOf(object) : menu.length)
    const shell: AppShell = {
      tenant: { id: tenant.id, name: tenant.name, industry: tenant.industry, initials: tenant.initials },
      role: strip(role),
      availableRoles: tenant.roles.map(strip),
      availableTenants: world.seeds.map(({ tenant: { id, name, industry } }) => ({ id, name, industry })),
      navigation: [
        { id: "home", label: "Home", icon: "home", target: { screen: "home" } },
        ...world.metadata
          .list(tenant.id)
          .filter(({ bundle }) => canReadObject(role, bundle.object.apiName))
          .sort((a, b) => place(a.bundle.object.apiName) - place(b.bundle.object.apiName))
          .map(({ bundle: { object } }) => ({ id: object.apiName, label: object.labelPlural, icon: object.icon, target: { object: object.apiName } })),
      ],
      canCustomise: role.customise,
    }
    return conditionalJson(c, shell)
  })

  // ---- Metadata and records ------------------------------------------------

  // #region generic-routes
  // `:object` is a parameter, not a word we typed. These routes were written
  // before anyone decided what the product would store.
  app.get("/metadata/:object", (c) =>
    conditionalJson(c, metadataFor(c.var.session, world.records.definition(c.var.session, c.req.param("object")))),
  )

  app.get("/objects/:object/records", (c) => {
    const { view, q, sort, direction, cursor, limit, filter } = c.req.query()
    return conditionalJson(
      c,
      world.records.query(c.var.session, c.req.param("object"), {
        view, q, sort, cursor,
        direction: direction === "desc" ? "desc" : direction === "asc" ? "asc" : undefined,
        limit: limit && Number.isFinite(Number(limit)) ? Number(limit) : undefined,
        filter: readFilter(filter),
      }),
    )
  })

  app.post("/objects/:object/records", async (c) => {
    const { values } = await readBody(c.req.raw, updateBody)
    return c.json(world.records.create(c.var.session, c.req.param("object"), values), 201)
  })

  app.get("/objects/:object/records/:id", (c) => {
    const { object, id } = c.req.param()
    const detail: RecordDetail = {
      record: world.records.get(c.var.session, object, id),
      buttons: buttonsFor(c.var.session, object, id, world.records.rawValues(c.var.session, object, id)),
      history: world.records.history(c.var.session, { object, id, limit: 10 }),
    }
    return conditionalJson(c, detail)
  })

  app.patch("/objects/:object/records/:id", async (c) => {
    const { values, revision } = await readBody(c.req.raw, updateBody)
    const { object, id } = c.req.param()
    return c.json(world.records.update(c.var.session, object, id, values, revision))
  })

  app.delete("/objects/:object/records/:id", (c) => {
    const { object, id } = c.req.param()
    world.records.delete(c.var.session, object, id)
    return c.body(null, 204)
  })
  // #endregion

  // ---- Screens and commands ------------------------------------------------

  app.get("/screens/:id", async (c) => {
    const { tenant } = c.var.session
    const definition = world.seeds.find((seed) => seed.tenant.id === tenant.id)?.screens.find((screen) => screen.id === c.req.param("id"))
    const screen = await composeScreen(definition, c.var.session, world.records, {
      failSection: c.req.header("X-Fail-Section"),
      forceVariant: c.req.header("X-Force-Variant"),
    })
    return c.json(screen)
  })

  app.post("/commands/:name", async (c) => {
    const params = await readBody(c.req.raw, z.record(z.string(), z.unknown()))
    return c.json(runCommand(c.req.param("name"), params, { session: c.var.session, records: world.records }))
  })

  // ---- Studio --------------------------------------------------------------

  app.post("/studio/objects", async (c) => {
    const text = (max: number) => z.string().trim().max(max)
    const body = await readBody(c.req.raw, z.object({ label: text(40).min(1, "Enter a name"), labelPlural: text(40).min(1, "Enter a plural name"), description: text(200) }))
    return c.json(studio.createObject(c.var.session, body), 201)
  })
  app.get("/studio/objects/:object", (c) => c.json(studio.state(c.var.session, c.req.param("object"))))
  app.put("/studio/objects/:object/draft", async (c) => c.json(studio.saveDraft(c.var.session, c.req.param("object"), await readBody(c.req.raw, z.unknown()))))
  app.delete("/studio/objects/:object/draft", (c) => {
    studio.discardDraft(c.var.session, c.req.param("object"))
    return c.body(null, 204)
  })
  app.post("/studio/objects/:object/check", async (c) => c.json(studio.check(c.var.session, c.req.param("object"), await readBody(c.req.raw, z.unknown()))))
  app.post("/studio/objects/:object/publish", async (c) => {
    const { note, basedOn } = await readBody(c.req.raw, z.object({ note: z.string().max(200), basedOn: z.number().int() }))
    return c.json(studio.publish(c.var.session, c.req.param("object"), note, basedOn), 201)
  })
  app.post("/studio/objects/:object/rollback", async (c) => {
    const { version } = await readBody(c.req.raw, z.object({ version: z.number().int() }))
    return c.json(studio.rollback(c.var.session, c.req.param("object"), version), 201)
  })

  // ---- Live updates --------------------------------------------------------

  // #region live-events
  // EventSource can't send headers, so the tenant is in the URL. The message
  // only says what changed. Clients fetch the change with their own permissions.
  app.get("/events", (c) => {
    const tenant = c.req.query("tenant")
    return streamSSE(c, async (stream) => {
      const queue: LiveEvent[] = []
      const unsubscribe = events.subscribe((event) => {
        if (event.tenant === "*" || event.tenant === tenant) queue.push(event)
      })
      stream.onAbort(unsubscribe)
      await stream.writeSSE({ event: "ready", data: "{}" })
      let idle = 0
      const started = Date.now()
      while (!stream.aborted && Date.now() - started < maxStreamMs) {
        const event = queue.shift()
        if (event) await stream.writeSSE({ event: "change", data: JSON.stringify(event) })
        else {
          await stream.sleep(150)
          if (++idle % 100 === 0) await stream.writeSSE({ event: "ping", data: "{}" })
        }
      }
      unsubscribe()
    })
  })
  // #endregion

  // ---- Looking inside (for the course) -------------------------------------

  const contracts = { app: appShellSchema, metadata: metadataResponseSchema, bundle: objectBundleSchema, records: recordPageSchema, screen: screenResponseSchema, lesson: lessonSchema, change: changeSchema }
  app.get("/contract/:name", (c) => {
    const name = c.req.param("name")
    if (!Object.hasOwn(contracts, name)) throw notFound(`Contract "${name}"`)
    return conditionalJson(c, z.toJSONSchema(contracts[name as keyof typeof contracts]))
  })

  app.get("/xray/storage/:object", (c) => {
    const { session } = c.var
    // Raw storage ignores field permissions, so only people who may customise can open it.
    if (!session.role.customise) throw forbidden(`${session.role.label} can't look at raw storage`)
    const object = c.req.param("object")
    const live = world.records.definition(session, object)
    const names = new Set(live.bundle.object.fields.map((field) => field.apiName))
    const view: StorageView = {
      object,
      mapping: [...world.metadata.entry(session.tenant.id, object)!.slots].map(([field, slot]) => ({ field, ...slot, retired: !names.has(field) })),
      rows: world.store.scan(session.tenant.id, object).slice(0, 8).map(({ org, object: name, id, slots }) => ({ org, object: name, id, slots })),
    }
    return c.json(view)
  })

  // ---- The course ----------------------------------------------------------

  app.get("/course", (c) => c.json(listLessons()))
  app.get("/course/:slug", (c) => {
    const lesson = getLesson(c.req.param("slug"))
    if (!lesson) throw notFound("Lesson")
    return conditionalJson(c, lesson)
  })
  app.get("/decisions", (c) => c.json(listDecisions()))
  app.get("/companies", (c) => c.json(listCompanies()))
  app.get("/sources", (c) => c.json(sources))

  app.post("/lab/reset", (c) => {
    world = createWorld(events)
    studio = new Studio(world, events)
    events.publish({ kind: "reset", tenant: "*" })
    return c.body(null, 204)
  })

  return app
}
