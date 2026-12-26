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

## Phase 5: The course (done)
- 13 lessons in `apps/server/src/course`, served as typed blocks and drawn by a block registry.
- 13 live demos, code read from the real files, quizzes, 30 sources.
- Landing page, Companies and Decisions.

## Phase 6: Verification (done)
Checked in a real browser against the production build:
- Nine flows: conditional and dependent fields, empty form, edit conflict across tabs, publishing
  in one tab and seeing it in another, rollback, commands, deletes, role switch, search and X-ray.
- axe accessibility scan of 18 pages in light and dark at 1360px and in light at 375px.
- Found and fixed on the way: a lost first click on submit when a blur error moved the button, a
  4px overflow on phones, formula descriptions without brackets, invalid list markup.

## Known limits
- 15 of the 30 sources were read in full. Airbnb, DoorDash and Salesforce refuse automated readers,
  so claims about them rest on search summaries. The Companies page marks which is which.
- The browser flows were run by hand-written scripts that aren't in the repository.
- No typed indexes in storage, so each query reads every row of an object.
- `breakdown` sections and boards read at most 100 records.
- Tenant and role come from headers (decision 009).
- On Vercel, data resets with each new function instance (decision 012).

## Good next steps
1. Add a `rating` field type and let the compiler lead the way.
2. Add an `essential` flag to sections, as Yelp does.
3. Split sections into layout and data, so old clients can keep their layout, as Duolingo does.
4. Copy searchable values into a typed index, as Salesforce does.
5. Bring the browser flows into the repository with `@playwright/test`.
