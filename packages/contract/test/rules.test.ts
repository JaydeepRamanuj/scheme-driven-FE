import { describe, expect, it } from "vitest"
import {
  describeExpression, evaluate, expressionSchema, fieldSchema, objectBundleSchema, optionsFor, validateRecord, variablesIn,
  type Expression, type FieldOf,
} from "../src/index.ts"

const scope = { status: "delayed", price: 200, cost: 150, from: "2026-01-01", to: "2026-01-05", empty: null }

describe("evaluate", () => {
  const cases: [string, Expression, unknown][] = [
    ["reads variables", { var: "status" }, "delayed"],
    ["treats unknown variables as null", { var: "nope" }, null],
    ["does not reach the prototype", { var: "constructor" }, null],
    ["compares", { op: "eq", args: [{ var: "status" }, "delayed"] }, true],
    ["checks membership", { op: "in", args: [{ var: "status" }, ["booked", "delayed"]] }, true],
    ["nests", { op: "divide", args: [{ op: "subtract", args: [{ var: "price" }, { var: "cost" }] }, { var: "price" }] }, 0.25],
    ["divides by zero safely", { op: "divide", args: [1, 0] }, null],
    ["counts days", { op: "daysBetween", args: [{ var: "from" }, { var: "to" }] }, 4],
    ["never orders blanks", { op: "lt", args: [{ var: "empty" }, 5] }, false],
    ["picks a branch", { op: "if", args: [{ op: "gt", args: [{ var: "price" }, 100] }, "big", "small"] }, "big"],
  ]
  it.each(cases)("%s", (_name, expression, expected) => {
    expect(expressionSchema.parse(expression)).toEqual(expression)
    expect(evaluate(expression, scope)).toBe(expected)
  })

  it("refuses operators it doesn't know", () => {
    expect(expressionSchema.safeParse({ op: "fetch", args: ["https://example.com"] }).success).toBe(false)
  })

  it("lists the fields a rule depends on", () => {
    expect(variablesIn({ op: "and", args: [{ var: "a" }, { op: "not", args: [{ var: "b" }] }, { var: "a" }] })).toEqual(["a", "b"])
  })

  it("reads as a sentence", () => {
    expect(describeExpression({ op: "eq", args: [{ var: "status" }, "delayed"] }, () => "Status")).toBe("Status is delayed")
    const margin: Expression = { op: "multiply", args: [100, { op: "divide", args: [{ op: "subtract", args: [{ var: "price" }, { var: "cost" }] }, { var: "price" }] }] }
    expect(describeExpression(margin)).toBe("100 × ((price − cost) ÷ price)")
  })
})

describe("field definitions", () => {
  it("only lets a select have options", () => {
    expect(fieldSchema.safeParse({ apiName: "a", label: "A", type: "select" }).success).toBe(false)
    expect(fieldSchema.safeParse({ apiName: "a", label: "A", type: "text" }).success).toBe(true)
  })
  it("rejects API names that wouldn't be safe identifiers", () => {
    expect(fieldSchema.safeParse({ apiName: "__proto__", label: "A", type: "text" }).success).toBe(false)
  })
})

describe("validateRecord", () => {
  const { object, layout } = objectBundleSchema.parse({
    object: {
      apiName: "parcel", label: "Parcel", labelPlural: "Parcels", description: "", icon: "x", nameField: "name",
      fields: [
        { apiName: "name", label: "Name", type: "text", required: true },
        { apiName: "status", label: "Status", type: "select", options: [{ value: "ok", label: "OK" }, { value: "late", label: "Late" }] },
        { apiName: "reason", label: "Reason", type: "text" },
        { apiName: "size", label: "Size", type: "select", options: [{ value: "s", label: "S" }, { value: "xl", label: "XL" }], dependsOn: { field: "status", allow: { ok: ["s"], late: ["xl"] } } },
      ],
    },
    layout: {
      sections: [{ id: "a", title: "A", items: [{ field: "name" }, { field: "status" }, { field: "reason", visibleWhen: { op: "eq", args: [{ var: "status" }, "late"] }, requiredWhen: { op: "eq", args: [{ var: "status" }, "late"] } }, { field: "size" }] }],
    },
    views: [{ id: "all", label: "All", columns: ["name"] }],
  })

  it("requires a field only while its rule says so", () => {
    expect(validateRecord(object, layout, { name: "A", status: "ok" })).toEqual({})
    expect(validateRecord(object, layout, { name: "A", status: "late" })).toEqual({ reason: "Reason is required" })
  })

  it("limits dependent options", () => {
    const size = object.fields[3] as FieldOf<"select">
    expect(optionsFor(size, { status: "ok" }).map((option) => option.value)).toEqual(["s"])
    expect(validateRecord(object, layout, { name: "A", status: "ok", size: "xl" })).toHaveProperty("size")
  })
})
