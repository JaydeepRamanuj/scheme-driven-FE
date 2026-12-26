import {
  appShellSchema, decisionSchema, lessonSchema, lessonSummarySchema, metadataResponseSchema, recordDetailSchema, recordPageSchema, screenResponseSchema, sourceSchema, storageViewSchema, studioStateSchema,
  type RawValues,
} from "@overprint/contract"
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { z } from "zod"
import { api } from "./api.ts"
import { useSession, type ClientSession } from "./session.ts"

/**
 * Query keys start with who is asking. Switch role and you get different
 * entries, never the previous person's data for a moment.
 */
const who = (s: ClientSession) => [s.tenant, s.role, s.clientVersion, s.device] as const

const get = <T>(session: ClientSession, group: string, path: string, schema: z.ZodType<T>, headers?: Record<string, string>) =>
  queryOptions({
    queryKey: [group, ...who(session), path, headers ?? null],
    queryFn: () => api(path, { schema, as: session, ...(headers ? { headers } : {}) }),
  })

export type SessionOverride = Partial<ClientSession>
const useWho = (override?: SessionOverride) => ({ ...useSession(), ...override })

export const useApp = (as?: SessionOverride) => useQuery(get(useWho(as), "app", "/app", appShellSchema))
export const useMetadata = (object: string, as?: SessionOverride) => useQuery(get(useWho(as), "metadata", `/metadata/${object}`, metadataResponseSchema))

export function useRecords(object: string, params: Record<string, string | undefined>, options: { as?: SessionOverride; enabled?: boolean } = {}) {
  const search = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])))
  return useQuery({
    ...get(useWho(options.as), "records", `/objects/${object}/records?${search}`, recordPageSchema),
    enabled: options.enabled ?? true,
    // Keep the old rows while a new sort or search loads, unless it's another object.
    placeholderData: (previous, query) => (String(query?.queryKey[5]).startsWith(`/objects/${object}/`) ? previous : undefined),
  })
}
export const useRecord = (object: string, id: string | undefined, as?: SessionOverride) =>
  useQuery({ ...get(useWho(as), "records", `/objects/${object}/records/${id}`, recordDetailSchema), enabled: Boolean(id) })

export const useScreen = (id: string, headers?: Record<string, string>, as?: SessionOverride) => useQuery(get(useWho(as), "screen", `/screens/${id}`, screenResponseSchema, headers))
export const useStudio = (object: string) => useQuery({ ...get(useWho(), "studio", `/studio/objects/${object}`, studioStateSchema), refetchOnWindowFocus: false, gcTime: 0 })
export const useStorageView = (object: string) => useQuery(get(useWho({ tenant: "kestrel", role: "operations" }), "storage", `/xray/storage/${object}`, storageViewSchema))

export const useLessons = () => useQuery({ queryKey: ["course"], queryFn: () => api("/course", { schema: z.array(lessonSummarySchema) }), staleTime: Infinity })
export const useLesson = (slug: string) => useQuery({ queryKey: ["course", slug], queryFn: () => api(`/course/${slug}`, { schema: lessonSchema }), staleTime: Infinity })
export const useDecisions = () => useQuery({ queryKey: ["decisions"], queryFn: () => api("/decisions", { schema: z.array(decisionSchema) }), staleTime: Infinity })
export const useSources = () => useQuery({ queryKey: ["sources"], queryFn: () => api("/sources", { schema: z.array(sourceSchema) }), staleTime: Infinity })

export const saveRecord = (object: string, record: { id: string; revision: number } | null, values: RawValues, as?: SessionOverride) =>
  record
    ? api(`/objects/${object}/records/${record.id}`, { method: "PATCH", body: { values, revision: record.revision }, ...(as ? { as } : {}) })
    : api(`/objects/${object}/records`, { method: "POST", body: { values }, ...(as ? { as } : {}) })

// #region live-updates
/** Listens for "something changed" and marks matching queries as out of date. */
export function useLiveUpdates() {
  const { tenant } = useSession()
  const client = useQueryClient()
  useEffect(() => {
    const source = new EventSource(`/api/events?tenant=${tenant}`)
    const refresh = (...groups: string[]) => groups.forEach((group) => void client.invalidateQueries({ queryKey: [group] }))
    source.addEventListener("change", (event) => {
      const change = JSON.parse(event.data) as { kind: "metadata" | "records" | "reset" }
      if (change.kind === "records") refresh("records", "screen", "storage")
      else refresh("app", "metadata", "records", "screen", "storage", "studio")
    })
    return () => source.close()
  }, [tenant, client])
}
// #endregion
