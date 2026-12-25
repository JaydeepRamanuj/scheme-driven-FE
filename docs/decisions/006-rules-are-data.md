# 006. Rules are a small tree of data, never code

**Status:** accepted

## Context
Schemas quickly need logic: "show Delay reason only when status is Delayed". Sending JavaScript and
evaluating it would let anyone who can edit a schema run code in every user's browser.

## Decision
Expressions are JSON: `{ "op": "eq", "args": [{ "var": "status" }, "delayed"] }`. One evaluator in the
contract package runs in both places. The operator list is fixed and small.

## Consequences
- The browser gives instant feedback and the server enforces the same rule, from the same function.
- Adding an operator is a code change. That friction is deliberate: a rule language that keeps
  growing turns into a bad programming language.
