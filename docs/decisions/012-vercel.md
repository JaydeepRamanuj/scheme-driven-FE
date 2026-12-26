# 012. Deploy to Vercel as static files plus one function

**Status:** accepted

## Context
This repository was already connected to Vercel, from when the demo was a static page. The new app needs
its API. Publishing only the client would give a green check and a broken site.

## Decision
The build writes Vercel's own output format: the client as static files, and the whole Hono API bundled
into a single function. The code is the same as in local development. Only the entry file differs.

## Alternatives
- **Client on Vercel, API on a server that is always on:** better for this app, but it needs a second host.
- **One function per route:** each would have its own memory, so they would disagree about the data.

## Consequences
- Data is in memory. It resets whenever Vercel starts a new instance, and with several visitors two
  instances can briefly disagree. Fine for a demo. A real product needs a database.
- Event streams close after 50 seconds, because functions have a time limit. Browsers reconnect.
