import { cp, mkdir, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { build } from "vite"
import { quotedFiles } from "../src/course/course.ts"

/**
 * Writes the folder layout Vercel deploys (its Build Output API): the client as
 * static files and the API as one function. Run after the client is built.
 */
const root = path.resolve(import.meta.dirname, "../../..")
const output = path.join(root, ".vercel/output")
const fn = path.join(output, "functions/api.func")
const json = (file: string, value: unknown) => writeFile(file, JSON.stringify(value, null, 2))

await rm(output, { recursive: true, force: true })
await mkdir(fn, { recursive: true })
await cp(path.join(root, "apps/web/dist"), path.join(output, "static"), { recursive: true })

await build({
  root: path.join(root, "apps/server"),
  configFile: false,
  logLevel: "warn",
  ssr: { noExternal: true },
  build: { ssr: "src/vercel.ts", outDir: fn, emptyOutDir: false, target: "node22", rollupOptions: { output: { entryFileNames: "index.mjs" } } },
})

// The course reads its code samples and decisions from disk, so they go along.
for (const file of ["docs/decisions", ...quotedFiles()]) await cp(path.join(root, file), path.join(fn, file), { recursive: true })

await json(path.join(fn, ".vc-config.json"), { runtime: "nodejs22.x", handler: "index.mjs", launcherType: "Nodejs", shouldAddHelpers: false, supportsResponseStreaming: true, maxDuration: 60 })
await json(path.join(output, "config.json"), {
  version: 3,
  routes: [
    { src: "/api(/.*)?", dest: "/api" },
    { src: "/assets/(.*)", headers: { "Cache-Control": "public, max-age=31536000, immutable" }, continue: true },
    { handle: "filesystem" },
    { src: "/.*", dest: "/index.html" },
  ],
})
