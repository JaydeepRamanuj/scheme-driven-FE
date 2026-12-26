# 007. Date versions on the server, fallbacks in the payload

**Status:** accepted

## Context
A browser tab left open for a week is an old client. So is a phone that never updates. Stripe pins
clients to a dated version and transforms responses backwards. Netflix gives new components a
fallback built from older ones.

## Decision
Use both, because they solve different problems:
- **Shape changed:** a version change module rewrites the response for older clients.
- **Component is new:** the section carries a `fallback` made of components older clients have.

The client also handles unknown types itself, as a last line of defence.

## Consequences
Server code always writes the newest shape. Old shapes live in small modules that can be deleted when
no client asks for them any more.
