import type { Problem } from "@overprint/contract"

/** Thrown anywhere in the server, turned into one JSON error shape in `app.ts`. */
export class ProblemError extends Error {
  readonly problem: Problem

  constructor(status: number, type: string, title: string, extra: Partial<Problem> = {}) {
    super(title)
    this.problem = { type, title, status, ...extra }
  }
}

export const notFound = (what: string) => new ProblemError(404, "not-found", `${what} not found`)
export const forbidden = (title: string, detail?: string) => new ProblemError(403, "forbidden", title, detail ? { detail } : {})
export const invalid = (fieldErrors: Record<string, string>) =>
  new ProblemError(422, "invalid-record", "Some fields need attention", { fieldErrors })
