import { z } from "zod"

/**
 * Rules as data.
 *
 * A schema soon needs logic: "show Delay reason when status is Delayed". We
 * never send JavaScript for that. We send a small tree, and this one evaluator
 * walks it in the browser and on the server.
 */

// #region expression-schema
export const OPERATORS = [
  // compare
  "eq", "neq", "gt", "gte", "lt", "lte", "in", "isBlank",
  // combine
  "and", "or", "not", "if",
  // calculate
  "add", "subtract", "multiply", "divide", "round", "concat", "today", "daysBetween",
] as const
export type Operator = (typeof OPERATORS)[number]

export type Literal = string | number | boolean | null
export type Expression =
  | Literal
  | Literal[]
  | { var: string }
  | { op: Operator; args: Expression[] }

const literal = z.union([z.string(), z.number(), z.boolean(), z.null()])

export const expressionSchema: z.ZodType<Expression> = z.lazy(() =>
  z.union([
    literal,
    z.array(literal),
    z.strictObject({ var: z.string() }),
    z.strictObject({ op: z.enum(OPERATORS), args: z.array(expressionSchema).max(12) }),
  ]),
)
// #endregion

export type Scope = Record<string, unknown>

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0)

const num = (value: unknown): number => {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Numbers compare as numbers. Everything else, ISO dates included, compares as text. */
const compare = (a: unknown, b: unknown): number => {
  if (typeof a === "number" || typeof b === "number") return num(a) - num(b)
  return String(a ?? "") < String(b ?? "") ? -1 : String(a ?? "") > String(b ?? "") ? 1 : 0
}

export const todayIso = () => new Date().toISOString().slice(0, 10)

// #region evaluate
/** Walks the tree. No `eval`, no loops, no access to anything outside `scope`. */
export function evaluate(expression: Expression, scope: Scope): unknown {
  if (expression === null || typeof expression !== "object" || Array.isArray(expression)) return expression
  if ("var" in expression) return Object.hasOwn(scope, expression.var) ? scope[expression.var] : null

  const { op, args } = expression
  const arg = (index: number) => evaluate(args[index] ?? null, scope)

  switch (op) {
    case "eq": return arg(0) === arg(1)
    case "neq": return arg(0) !== arg(1)
    case "in": return (arg(1) as unknown[] | null)?.includes(arg(0)) ?? false
    case "isBlank": return isBlank(arg(0))

    // An empty field is "not known yet", so ordering comparisons on it are never true.
    case "gt": return !isBlank(arg(0)) && !isBlank(arg(1)) && compare(arg(0), arg(1)) > 0
    case "gte": return !isBlank(arg(0)) && !isBlank(arg(1)) && compare(arg(0), arg(1)) >= 0
    case "lt": return !isBlank(arg(0)) && !isBlank(arg(1)) && compare(arg(0), arg(1)) < 0
    case "lte": return !isBlank(arg(0)) && !isBlank(arg(1)) && compare(arg(0), arg(1)) <= 0

    case "and": return args.every((_, i) => Boolean(arg(i)))
    case "or": return args.some((_, i) => Boolean(arg(i)))
    case "not": return !arg(0)
    case "if": return arg(0) ? arg(1) : arg(2)

    case "add": return args.reduce<number>((sum, _, i) => sum + num(arg(i)), 0)
    case "subtract": return num(arg(0)) - num(arg(1))
    case "multiply": return args.reduce<number>((product, _, i) => product * num(arg(i)), 1)
    case "divide": return num(arg(1)) === 0 ? null : num(arg(0)) / num(arg(1))
    case "round": return Number(num(arg(0)).toFixed(num(arg(1))))
    case "concat": return args.map((_, i) => String(arg(i) ?? "")).join("")
    case "today": return todayIso()
    case "daysBetween": {
      if (isBlank(arg(0)) || isBlank(arg(1))) return null
      const days = (Date.parse(String(arg(1))) - Date.parse(String(arg(0)))) / 86_400_000
      return Number.isFinite(days) ? Math.round(days) : null
    }
  }
}
// #endregion

/** `undefined` means "no rule", which is not the same as a rule that says no. */
export const passes = (rule: Expression | undefined, scope: Scope, whenAbsent = true) =>
  rule === undefined ? whenAbsent : Boolean(evaluate(rule, scope))

/** Every field a rule reads. Used to find broken rules before publishing. */
export function variablesIn(expression: Expression | undefined): string[] {
  if (expression === undefined || expression === null || typeof expression !== "object" || Array.isArray(expression)) return []
  if ("var" in expression) return [expression.var]
  return [...new Set(expression.args.flatMap(variablesIn))]
}

const WORDS: Partial<Record<Operator, string>> = {
  eq: "is", neq: "is not", gt: "is more than", gte: "is at least", lt: "is less than", lte: "is at most", in: "is one of",
}

/** Turns a rule into a sentence, so people can review it without reading JSON. */
export function describeExpression(expression: Expression, label: (field: string) => string = (f) => f): string {
  if (Array.isArray(expression)) return expression.map((v) => String(v)).join(", ")
  if (expression === null) return "empty"
  if (typeof expression !== "object") return String(expression)
  if ("var" in expression) return label(expression.var)
  const [a = null, b = null, c = null] = expression.args
  const say = (e: Expression) => describeExpression(e, label)
  // A sum inside a sum keeps its brackets, or "100 × (a − b)" would read as "100 × a − b".
  const part = (e: Expression) => (e && typeof e === "object" && "op" in e && ["add", "subtract", "multiply", "divide"].includes(e.op) ? `(${say(e)})` : say(e))
  const word = WORDS[expression.op]
  if (word) return `${say(a)} ${word} ${say(b)}`
  switch (expression.op) {
    case "and": return expression.args.map(say).join(" and ")
    case "or": return expression.args.map(say).join(" or ")
    case "not": return `not (${say(a)})`
    case "isBlank": return `${say(a)} is empty`
    case "if": return `if ${say(a)} then ${say(b)}, otherwise ${say(c)}`
    case "today": return "today"
    case "daysBetween": return `days from ${say(a)} to ${say(b)}`
    case "add": return expression.args.map(part).join(" + ")
    case "subtract": return `${part(a)} − ${part(b)}`
    case "multiply": return expression.args.map(part).join(" × ")
    case "divide": return `${part(a)} ÷ ${part(b)}`
    case "round": return say(a)
    default: return expression.args.map(say).join(" ")
  }
}
