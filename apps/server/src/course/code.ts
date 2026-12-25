import { readFileSync } from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "../../../..")

/**
 * Reads the lines between `#region name` and its `#endregion` from a real
 * source file. Only files named by a lesson are ever read, never a path from a request.
 */
export function readRegion(file: string, region: string): { code: string; startLine: number } {
  const lines = readFileSync(path.join(root, file), "utf8").split("\n")
  const start = lines.findIndex((line) => new RegExp(`#region ${region}\\s*(\\*/)?\\s*$`).test(line))
  if (start === -1) throw new Error(`No region "${region}" in ${file}`)

  let depth = 1
  let end = start + 1
  for (; end < lines.length; end++) {
    if (/#region /.test(lines[end]!)) depth++
    else if (/#endregion/.test(lines[end]!) && --depth === 0) break
  }
  if (depth !== 0) throw new Error(`Region "${region}" in ${file} is never closed`)

  const body = lines.slice(start + 1, end).filter((line) => !/#(end)?region/.test(line))
  const indent = Math.min(...body.filter((line) => line.trim()).map((line) => line.search(/\S/)))
  return { code: body.map((line) => line.slice(indent)).join("\n").trim(), startLine: start + 2 }
}
