# Overprint

A working, multi-tenant product whose forms, tables, pages and rules come from an API, together
with a 13-lesson course that explains how it works and how larger companies do the same.

```bash
npm install
npm run dev        # API on :8787, app on http://localhost:5173
```

Node 22 or newer. There is no database: data lives in memory and resets when the API restarts.

## Where to start

1. Open the app and press **Start the course**.
2. Keep **Product** open in a second tab. Turn on **X-ray** to see what is schema, data and rules.
3. Change something in **Studio** and watch the product change without a reload.

## What is in here

| Folder | What it is |
|---|---|
| `packages/contract` | Types, runtime checks and the rule language, shared by both sides |
| `apps/server` | Hono API: metadata, storage, records, screens, versions, Studio, course |
| `apps/web` | React client: renderers, product, Studio, course |
| `docs/PLAN.md` | Scope, architecture and phases |
| `docs/decisions` | Why each choice was made, and what lost |
| `docs/HANDOFF.md` | Current state and ideas for what's next |

## The API

| Route | Purpose |
|---|---|
| `GET /api/app` | Who am I, and what is in my menu |
| `GET /api/metadata/:object` | Definition, layout and lists for one object, cut down to my role |
| `GET, POST /api/objects/:object/records` | List, search, sort, filter, create |
| `GET, PATCH, DELETE /api/objects/:object/records/:id` | One record, with the buttons it offers now |
| `GET /api/screens/:id` | A server-driven screen |
| `POST /api/commands/:name` | A business operation. Replies with effects |
| `/api/studio/objects/...` | Draft, check, publish, roll back |
| `GET /api/events` | Server-sent change notices |
| `GET /api/contract/:name` | The contract as JSON Schema |
| `GET /api/xray/storage/:object` | Rows as they are really stored |

Try it as different people:

```bash
curl -s localhost:8787/api/metadata/shipment -H 'X-Role: dispatcher'
curl -s localhost:8787/api/screens/home -H 'X-Client-Version: 2026-03-01'
curl -s localhost:8787/api/objects/patient/records -H 'X-Tenant: marigold'
```

## Commands

| Command | Does |
|---|---|
| `npm run dev` | API and app with live reload |
| `npm test` | All tests |
| `npm run check` | Types, tests and production build |
| `npm run build && npm start` | One process serving both on :8787 |

## Deploying

Vercel builds this repository as it is (`vercel.json`). The client is served as static files and the API
runs as one function. Data resets whenever Vercel starts a new instance: see
[decision 012](docs/decisions/012-vercel.md).

## Not for production

Tenant and role come from request headers that anyone can type. See
[decision 009](docs/decisions/009-no-real-auth.md).

Half of the company sources were read in full. The others, including Airbnb, DoorDash and Salesforce,
were only available as search summaries. The app marks which is which, so check those before quoting.
