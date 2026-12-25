# 001. Start over, keep the idea

**Status:** accepted

## Context
The first demo proved the point to a manager: a schema can produce a table and a form. But the
schema lived in the browser bundle (`mockApi.ts`), so changing it still needed a deploy. The API
calls were simulated with timers. That hides the hard parts, which are the parts worth learning.

## Decision
Rebuild from an empty folder. The old code stays in git history (`git show 4e5c482`).

## Consequences
- We lose nothing we would have kept: the renderer idea is about 50 lines and gets rewritten better.
- The course can compare "before" and "after" honestly, because both exist in this repository.
