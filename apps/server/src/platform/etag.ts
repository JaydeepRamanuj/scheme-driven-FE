import { createHash } from "node:crypto"
import type { Context } from "hono"

// #region conditional-json
/**
 * Sends JSON with a fingerprint of its contents. If the client already holds
 * that exact fingerprint, it gets an empty 304 and keeps using its copy.
 */
export function conditionalJson(c: Context, body: unknown) {
  const json = JSON.stringify(body)
  const etag = `"${createHash("sha1").update(json).digest("base64url").slice(0, 16)}"`

  c.header("ETag", etag)
  // "no-cache" means "keep it, but check with me before using it".
  c.header("Cache-Control", "private, no-cache")
  // The same URL gives different answers to different callers. Without this line
  // a shared cache could hand an admin's metadata to a receptionist.
  c.header("Vary", "X-Tenant, X-Role, X-Client-Version, X-Device")

  if (c.req.header("If-None-Match") === etag) return c.body(null, 304)
  return c.body(json, 200, { "Content-Type": "application/json; charset=UTF-8" })
}
// #endregion
