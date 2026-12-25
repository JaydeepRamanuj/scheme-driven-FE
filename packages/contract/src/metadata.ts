import { z } from "zod"
import { expressionSchema } from "./expression.ts"

/** API names are permanent identifiers. Labels are for people and can change any time. */
export const apiName = z.string().regex(/^[a-z][a-zA-Z0-9]{0,39}$/, "Use letters and digits, starting with a lowercase letter")
export const roleId = z.string().min(1)

/** Meaning, not colour. The client decides what "good" looks like in its own design system. */
export const toneSchema = z.enum(["neutral", "info", "good", "warn", "bad"])
export type Tone = z.infer<typeof toneSchema>

export const optionSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
  tone: toneSchema.default("neutral"),
})
export type Option = z.infer<typeof optionSchema>

// #region field-schema
const fieldBase = {
  apiName,
  label: z.string().min(1).max(60),
  helpText: z.string().max(200).optional(),
  required: z.boolean().optional(),
  /** Field-level security. Absent means every role that can see the object. */
  access: z.object({ read: z.array(roleId).optional(), write: z.array(roleId).optional() }).optional(),
}

/**
 * A field is a union discriminated by `type`. A `select` must have options and
 * a `text` cannot have them, and both TypeScript and Zod know it.
 */
export const fieldSchema = z.discriminatedUnion("type", [
  z.object({ ...fieldBase, type: z.literal("text"), maxLength: z.number().int().positive().optional(), unique: z.boolean().optional() }),
  z.object({ ...fieldBase, type: z.literal("longText"), maxLength: z.number().int().positive().optional() }),
  z.object({ ...fieldBase, type: z.literal("email"), unique: z.boolean().optional() }),
  z.object({ ...fieldBase, type: z.literal("number"), min: z.number().optional(), max: z.number().optional(), unit: z.string().optional() }),
  z.object({ ...fieldBase, type: z.literal("currency"), currency: z.string().length(3), min: z.number().optional(), max: z.number().optional() }),
  z.object({ ...fieldBase, type: z.literal("boolean") }),
  z.object({ ...fieldBase, type: z.literal("date") }),
  z.object({
    ...fieldBase,
    type: z.literal("select"),
    options: z.array(optionSchema).min(1),
    /** A dependent picklist: the other field's value decides which options are offered. */
    dependsOn: z.object({ field: apiName, allow: z.record(z.string(), z.array(z.string())) }).optional(),
  }),
  z.object({ ...fieldBase, type: z.literal("reference"), to: apiName }),
  z.object({ ...fieldBase, type: z.literal("formula"), expression: expressionSchema, returns: z.enum(["number", "text"]), unit: z.string().optional() }),
])
export type Field = z.infer<typeof fieldSchema>
export type FieldType = Field["type"]
export type FieldOf<T extends FieldType> = Extract<Field, { type: T }>
// #endregion

export const FIELD_TYPES = ["text", "longText", "email", "number", "currency", "boolean", "date", "select", "reference", "formula"] as const satisfies readonly FieldType[]

/** A check across fields, such as "due date must be after pickup date". */
export const validationRuleSchema = z.object({
  id: z.string().min(1),
  /** The record is INVALID when this is true. Reads like the error message. */
  invalidWhen: expressionSchema,
  message: z.string().min(1),
  field: apiName.optional(),
})
export type ValidationRule = z.infer<typeof validationRuleSchema>

export const objectDefinitionSchema = z.object({
  apiName,
  label: z.string().min(1).max(40),
  labelPlural: z.string().min(1).max(40),
  description: z.string().max(200),
  icon: z.string(),
  /** The field used as the record's title in links, pickers and headings. */
  nameField: apiName,
  fields: z.array(fieldSchema).min(1),
  validationRules: z.array(validationRuleSchema).default([]),
})
export type ObjectDefinition = z.infer<typeof objectDefinitionSchema>

// #region layout-schema
/** The same field can be required, hidden or read-only on one form and not another. */
export const layoutItemSchema = z.object({
  field: apiName,
  span: z.union([z.literal(1), z.literal(2)]).default(1),
  visibleWhen: expressionSchema.optional(),
  requiredWhen: expressionSchema.optional(),
  readOnly: z.boolean().optional(),
})
export type LayoutItem = z.infer<typeof layoutItemSchema>

export const layoutSchema = z.object({
  sections: z.array(
    z.object({ id: z.string().min(1), title: z.string().min(1), hint: z.string().optional(), items: z.array(layoutItemSchema) }),
  ).min(1),
})
export type Layout = z.infer<typeof layoutSchema>
// #endregion

export const listViewSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  /** "board" needs `groupBy`; anything a client can't draw falls back to a table. */
  type: z.enum(["table", "board"]).default("table"),
  columns: z.array(apiName).min(1),
  filter: expressionSchema.optional(),
  sort: z.object({ field: apiName, direction: z.enum(["asc", "desc"]) }).optional(),
  groupBy: apiName.optional(),
})
export type ListView = z.infer<typeof listViewSchema>

/** Definition, layout and views change together, so they are published together. */
export const objectBundleSchema = z.object({
  object: objectDefinitionSchema,
  layout: layoutSchema,
  views: z.array(listViewSchema).min(1),
})
export type ObjectBundle = z.infer<typeof objectBundleSchema>

export const permissionsSchema = z.object({ create: z.boolean(), edit: z.boolean(), delete: z.boolean(), customise: z.boolean() })
export type Permissions = z.infer<typeof permissionsSchema>

/** What the runtime API returns: a bundle already filtered for the caller. */
export const metadataResponseSchema = objectBundleSchema.extend({
  version: z.number().int(),
  permissions: permissionsSchema,
  /** Fields this caller can see but not change. */
  readOnlyFields: z.array(apiName),
})
export type MetadataResponse = z.infer<typeof metadataResponseSchema>

// #region app-shell-schema
/** Even the navigation is data: the client asks who it is and what it may open. */
export const appShellSchema = z.object({
  tenant: z.object({ id: z.string(), name: z.string(), industry: z.string(), initials: z.string() }),
  role: z.object({ id: roleId, label: z.string(), description: z.string() }),
  availableRoles: z.array(z.object({ id: roleId, label: z.string(), description: z.string() })),
  availableTenants: z.array(z.object({ id: z.string(), name: z.string(), industry: z.string() })),
  navigation: z.array(
    z.object({ id: z.string(), label: z.string(), icon: z.string(), target: z.union([z.object({ screen: z.string() }), z.object({ object: apiName })]) }),
  ),
  canCustomise: z.boolean(),
})
export type AppShell = z.infer<typeof appShellSchema>
// #endregion
