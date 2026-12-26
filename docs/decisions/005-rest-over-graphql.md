# 005. Plain REST with a combined metadata endpoint

**Status:** accepted

## Context
A record page needs a definition, a layout, a view and data. Fetching each separately is four round
trips before anything appears.

## Decision
REST, with two endpoint families. `GET /api/metadata/:object` returns definition, layout and views
together. `GET /api/objects/:object/records` returns data. They are separate because they change at
different speeds: metadata maybe weekly, records every minute. Separate URLs can be cached separately.

## Consequences
The client needs two requests on a cold start and one afterwards. Every request is readable in the
network tab.
