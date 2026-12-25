# 004. Store every object in one generic table

**Status:** accepted

## Context
If publishing a new field means running `ALTER TABLE`, users can't add fields themselves. Salesforce
solves this by keeping definitions in metadata tables and values in one wide table with generic
string columns.

## Decision
Imitate it in memory: a single array of rows shaped `{ org, object, id, slots: (string | null)[] }`.
Metadata maps `status` to slot 3. Values are stored as canonical strings and cast on read.

## Alternatives
- **JSON column per record** (common today with Postgres `jsonb`): simpler, and what I would pick
  for a new product of modest size. It teaches less, because the mapping step disappears.
- **A real table per object:** fast and familiar, but needs migrations for each customer change.

## Consequences
You can open the X-ray and see the same record as rows of anonymous strings and as a typed object.
Typed indexes are missing, so sorting casts every value. The storage lesson explains how Salesforce
handles that with separate index tables.
