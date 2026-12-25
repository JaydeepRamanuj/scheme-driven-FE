# 008. Publishing creates an immutable version

**Status:** accepted

## Context
A schema edit is a production deploy without a pull request. It needs the same safety: a draft,
a check, a history, and a way back.

## Decision
An object's definition, layout and views travel together as one bundle. Publishing appends a new
numbered version and moves the "live" pointer. Nothing is edited in place. Rollback publishes an old
version again as a new one, so history only grows.

Before publishing, the server compares draft and live and sorts changes into **safe**, **warning** and
**blocked**. Changing a field's type is blocked, which is also Shopify's rule for its definitions.

## Consequences
Removing a field hides it but keeps its slot and values, so rollback brings the data back.
