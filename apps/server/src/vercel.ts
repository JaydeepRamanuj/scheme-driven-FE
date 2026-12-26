import { getRequestListener } from "@hono/node-server"
import { createApp } from "./app.ts"

/**
 * The API as a Vercel function. Data still lives in memory, so it resets when
 * Vercel starts a new instance. See docs/decisions/012.
 */
export default getRequestListener(createApp({ maxStreamMs: 50_000 }).fetch)
