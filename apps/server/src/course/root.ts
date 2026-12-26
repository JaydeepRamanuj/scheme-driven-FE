import { existsSync } from "node:fs"
import path from "node:path"

/**
 * The folder that holds `docs/` and the source files lessons quote. Found by
 * walking up, because the bundled server on Vercel sits at another depth.
 */
function findRoot(from: string): string {
  if (existsSync(path.join(from, "docs/decisions"))) return from
  const parent = path.dirname(from)
  if (parent === from) throw new Error("Can't find docs/decisions above the server")
  return findRoot(parent)
}

export const projectRoot = findRoot(import.meta.dirname)
