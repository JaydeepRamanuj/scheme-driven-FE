# 002. Build metadata-driven UI and server-driven UI

**Status:** accepted

## Context
"Schema-driven frontend" is used for two different systems. In one, the server describes data and
the client works out a form or table (Salesforce). In the other, the server describes a screen as
a list of sections (Airbnb). Tutorials usually show one and call it the whole idea.

## Decision
Build both, side by side, in one product. Record pages use metadata. Home pages use sections.

## Alternatives
- **Only metadata:** simplest, but it cannot express a home page. You end up inventing sections anyway.
- **Only server-driven screens:** the server would send a full form tree for every object, repeating
  what the field definitions already say.

## Consequences
Two registries exist in the client (fields and sections). The course has to be clear about when to
reach for which one.
