import { existsSync } from "node:fs"
import path from "node:path"
import { serve } from "@hono/node-server"
import { serveStatic } from "@hono/node-server/serve-static"
import { Hono } from "hono"
import { createApp } from "./app.ts"

const port = Number(process.env.PORT ?? 8787)
const root = new Hono()
root.route("/", createApp())

// In production one process serves the API and the built client.
const dist = path.resolve(import.meta.dirname, "../../web/dist")
if (process.env.NODE_ENV === "production" && existsSync(dist)) {
  const relative = path.relative(process.cwd(), dist)
  root.use("*", serveStatic({ root: relative }))
  root.get("*", serveStatic({ root: relative, path: "index.html" }))
}

serve({ fetch: root.fetch, port }, () => console.log(`Overprint is listening on http://localhost:${port}`))
