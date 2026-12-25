# Handoff

Where the project stands and what comes next. Updated at the end of each phase.

## Phase 0: Foundation (done)
- Old demo removed, still in git history at `4e5c482`.
- npm workspaces: `packages/contract`, `apps/server`, `apps/web`.
- shadcn/ui installed in `apps/web` (Radix base, `nova` preset).
- Plan and first eleven decisions written.

## Phase 1: Metadata engine (done)
- `packages/contract`: field union, layouts, views, rule evaluator, record validation.
- `apps/server`: flex storage, versioned metadata registry, one record service for all objects,
  object and field permissions, history.
- Two tenants with seed data: Kestrel Freight and Marigold Clinics.

## Phase 2: Server-driven screens (done)
- Screen definitions, section resolvers, isolated failures, experiments, commands with effects.
- Version change modules for clients `2026-03-01`, `2026-06-01` and `2026-10-01`.
- ETag responses, server-sent change events, Studio API (draft, check, publish, roll back).
- 47 tests in `packages/contract/test` and `apps/server/test`.

## Phase 3: Web client (done)
- Metadata side: field registry, one form, table, board and detail page for every object.
- Server-driven side: section registry per app build, action handlers, per-section validation.
- X-ray mode, Requests panel, session bar (business, role, app build, experiment group).
- `apps/web/test/no-domain-words.test.ts` fails if product code mentions the business.

## Phase 4: Studio (done)
- Edit fields, options, conditions, visibility per role, list columns. Create whole objects.
- Drafts save themselves and come back with a list of safe, warning and blocked changes.
- Publish with a note, version history, roll back.
- Draft edits are pure functions in `apps/web/src/studio/draft.ts`, with tests.

**Next:** Phase 5, the course.
