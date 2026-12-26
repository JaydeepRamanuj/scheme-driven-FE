# Plan

Overprint is a learning project: a working multi-tenant product whose screens, forms, tables and
rules come from an API, wrapped in a course that explains how it works and how larger companies
approach the same problem.

## What "done" means

1. Real HTTP APIs, with in-memory storage. Restarting the server resets everything.
2. Two businesses that look unrelated (a freight company and a clinic group) run on the same code.
   Nothing in `apps/web` knows what a shipment or a patient is. A test enforces that.
3. You can change a definition in Studio, publish it, and watch the API, the forms and the
   tables change without a deploy.
4. Every pattern has a lesson: the problem, who uses it, how it is built here, the real code,
   a live demo you can break, and what it costs.

## Two layers people often mix up

| | Metadata-driven UI | Server-driven UI |
|---|---|---|
| The server describes | the **data** (fields, types, rules, layout) | the **screen** (sections, order, actions) |
| The client decides | how a "currency" or "select" looks | how a "stat row" or "record list" looks |
| Good for | hundreds of similar CRUD screens, per-customer customisation | home pages, dashboards, onboarding, experiments |
| Known for it | Salesforce, Shopify custom data | Airbnb, Netflix, Yelp, Shopify's Shop app |

Overprint builds both, because most real products need both.

## Architecture

```
packages/contract   What server and client agree on: types, runtime validation, the rule language
apps/server         Hono API: metadata registry, flex storage, records, screens, versions, Studio, course
apps/web            React client: renderer registries, product app, Studio, course reader, X-ray
docs/decisions      Why each choice was made (also readable inside the app)
```

## Phases

| # | Phase | Ships |
|---|---|---|
| 0 | Foundation | Workspace, plan, decision log |
| 1 | Metadata engine | Contract, flex storage, generic records API, permissions, rules, tests |
| 2 | Server-driven screens | Sections, actions, versioning, ETag caching, live updates, experiments, tests |
| 3 | Web client | Design system, renderers, the product app, X-ray inspector |
| 4 | Studio | Draft, impact check, publish, history, rollback |
| 5 | Course | Lessons with live demos and code read from the real files, company field notes |
| 6 | Verification | Browser checks, accessibility, docs, handoff |

Each phase ends with passing checks, an update to `docs/HANDOFF.md`, a commit and a push.
