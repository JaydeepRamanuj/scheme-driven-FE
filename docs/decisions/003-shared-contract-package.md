# 003. One contract package, validated at runtime

**Status:** accepted

## Context
Airbnb credits a single shared schema across web, iOS and Android for making its system scale. If
server and client each write their own idea of a "field", they drift, and the drift shows up as a
blank screen in production.

## Decision
`packages/contract` holds Zod schemas. TypeScript types are inferred from them, so there is one
definition, not a type plus a validator. The server checks what it sends, and the client checks
what it receives.

## Alternatives
- **GraphQL** (Airbnb, Netflix, Yelp's API layer): excellent for several clients picking fields. It
  adds a schema language, codegen and a gateway to learn before you reach the actual idea.
- **Protobuf** (Lyft uses it for small payloads): compact and strongly typed, but you can't read it
  in the network tab, and reading it is the point here.
- **Plain TypeScript types:** disappear at runtime, so they cannot protect you from an old server.

## Consequences
A server and client in different languages would need JSON Schema or protobuf instead. Zod can emit
JSON Schema, and the API exposes it at `/api/contract/:name`.
