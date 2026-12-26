import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { expect, it } from "vitest"

/**
 * The promise of the whole project: the product client doesn't know what the
 * product is about. If someone writes `if (object === "shipment")`, this fails.
 */
const GENERIC = ["metadata", "sdui", "layout", "pages/product.tsx", "studio"]
const DOMAIN = /\b(shipments?|carriers?|depots?|patients?|practitioners?|appointments?|clinic|freight|kestrel|marigold)\b/i

const root = path.resolve(import.meta.dirname, "../src")
const files = (target: string): string[] => {
  const full = path.join(root, target)
  if (/\.tsx?$/.test(target)) return [full]
  return readdirSync(full, { recursive: true, encoding: "utf8" }).filter((name) => /\.tsx?$/.test(name)).map((name) => path.join(full, name))
}
const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "")

it.each(GENERIC)("%s never mentions the business", (target) => {
  for (const file of files(target)) {
    const lines = withoutComments(readFileSync(file, "utf8")).split("\n").filter((line) => DOMAIN.test(line))
    expect(lines, path.relative(root, file)).toEqual([])
  }
})
