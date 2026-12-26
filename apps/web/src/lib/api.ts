import { problemSchema, type Problem } from "@overprint/contract"
import type { z } from "zod"
import { sessionStore, type ClientSession } from "./session.ts"
import { createStore } from "./store.ts"

export class ApiProblem extends Error {
  readonly problem: Problem
  constructor(problem: Problem) {
    super(problem.title)
    this.problem = problem
  }
}

/** Every call is remembered so the Requests panel can show it. */
export interface LoggedRequest {
  id: number
  method: string
  path: string
  status: number
  ms: number
  /** Bytes of JSON received. A 304 receives none. */
  bytes: number
  sentHeaders: Record<string, string>
  etag: string | null
  requestBody?: unknown
  responseBody: unknown
}
export const requestLog = createStore<LoggedRequest[]>([])
let requestId = 0

interface Options<T> {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
  body?: unknown
  headers?: Record<string, string>
  /** Pretend to be someone else for this call only. Used by lesson demos. */
  as?: Partial<ClientSession>
  /** Leave this call out of the Requests panel. For demos that send dozens at once. */
  quiet?: boolean
  /** Checks the response before anything else sees it. */
  schema?: z.ZodType<T>
}

// #region etag-cache
const etagCache = new Map<string, { etag: string; body: unknown }>()

export async function api<T = unknown>(path: string, { method = "GET", body, headers = {}, as, quiet = false, schema }: Options<T> = {}): Promise<T> {
  const session = { ...sessionStore.get(), ...as }
  const sent: Record<string, string> = {
    "X-Tenant": session.tenant,
    ...(session.role ? { "X-Role": session.role } : {}),
    "X-Client-Version": session.clientVersion,
    "X-Device": session.device,
    ...headers,
  }

  // The key includes who is asking, for the same reason the server sends Vary.
  const cacheKey = `${path} ${JSON.stringify(sent)}`
  const cached = method === "GET" ? etagCache.get(cacheKey) : undefined
  if (cached) sent["If-None-Match"] = cached.etag
  // #endregion

  const started = performance.now()
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? sent : { ...sent, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiProblem({ type: "offline", title: "Can't reach the server", status: 0, detail: "Check that the API is running, then try again." })
  }

  const text = await response.text()
  const notModified = response.status === 304 && cached
  let data: unknown = notModified ? cached.body : null
  if (!notModified && text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null // for example, the dev proxy's plain-text answer while the API restarts
    }
  }

  const etag = response.headers.get("ETag")
  if (!quiet) requestLog.set((log) =>
    [{ id: ++requestId, method, path, status: response.status, ms: Math.round(performance.now() - started), bytes: new Blob([text]).size, sentHeaders: sent, etag, requestBody: body, responseBody: data }, ...log].slice(0, 60),
  )

  if (!response.ok && !notModified) {
    const problem = problemSchema.safeParse(data)
    throw new ApiProblem(problem.success ? problem.data : { type: "server-error", title: "The server didn't answer properly", status: response.status, detail: "It may be restarting. Try again in a moment." })
  }
  if (method === "GET" && etag && !notModified) etagCache.set(cacheKey, { etag, body: data })

  if (!schema) return data as T
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    console.error(`Response of ${path} breaks the contract`, parsed.error)
    throw new ApiProblem({ type: "contract", title: "The server sent something this app doesn't understand", status: response.status, detail: parsed.error.issues[0]?.message ?? "" })
  }
  return parsed.data
}

export const problemOf = (error: unknown): Problem =>
  error instanceof ApiProblem ? error.problem : { type: "unknown", title: "Something went wrong", status: 0, detail: error instanceof Error ? error.message : "" }
