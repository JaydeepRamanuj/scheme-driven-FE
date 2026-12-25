import { objectBundleSchema } from "@overprint/contract"
import { describe, expect, it } from "vitest"
import { addField, moveField, readSimpleRule, removeField, renameField, toApiName, toggleColumn, writeSimpleRule } from "../src/studio/draft.ts"

const bundle = objectBundleSchema.parse({
  object: { apiName: "thing", label: "Thing", labelPlural: "Things", description: "", icon: "x", nameField: "name", fields: [{ apiName: "name", label: "Name", type: "text" }, { apiName: "size", label: "Size", type: "number" }] },
  layout: { sections: [{ id: "a", title: "A", items: [{ field: "name" }] }, { id: "b", title: "B", items: [{ field: "size" }] }] },
  views: [{ id: "all", label: "All", columns: ["name", "size"] }],
})
const order = (b: typeof bundle) => b.layout.sections.map((section) => section.items.map((item) => item.field))

describe("draft edits", () => {
  it("makes safe, unique API names", () => {
    expect(toApiName("Çargo Type!", [])).toBe("cargoType")
    expect(toApiName("Name", ["name"])).toBe("name2")
    expect(toApiName("123", [])).toBe("field")
  })
  it("places new fields on the form and stays valid", () => {
    const next = addField(bundle, "select", []).bundle
    expect(order(next)[1]).toEqual(["size", "newChoice"])
    expect(objectBundleSchema.safeParse(next).success).toBe(true)
  })
  it("removes and renames a field everywhere", () => {
    expect(order(removeField(bundle, "size"))).toEqual([["name"], []])
    expect(removeField(bundle, "size").views[0]!.columns).toEqual(["name"])
    expect(renameField(bundle, "size", "volume").views[0]!.columns).toEqual(["name", "volume"])
  })
  it("moves fields across sections and stops at the ends", () => {
    expect(order(moveField(bundle, "name", 1))).toEqual([[], ["name", "size"]])
    expect(order(moveField(bundle, "size", -1))).toEqual([["name", "size"], []])
    expect(moveField(bundle, "name", -1)).toBe(bundle)
  })
  it("never leaves a view without columns", () => {
    expect(toggleColumn(toggleColumn(bundle, "all", "name"), "all", "size").views[0]!.columns).toEqual(["size"])
  })
  it("round-trips simple rules and leaves complex ones alone", () => {
    const rule = { field: "size", op: "eq", value: "x" } as const
    expect(readSimpleRule(writeSimpleRule(rule))).toEqual(rule)
    expect(readSimpleRule({ op: "and", args: [] })).toBe("complex")
  })
})
