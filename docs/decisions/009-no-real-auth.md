# 009. Tenant and role come from headers

**Status:** accepted, learning project only

## Context
Permissions are central to the subject. Login pages are not.

## Decision
The client sends `X-Tenant` and `X-Role`. The server treats them as the caller's identity and applies
object and field permissions properly from there on.

## Consequences
**Never copy this part.** Anyone can claim any role. In a real system both values come from a verified
session or signed token. Everything after that step is realistic: fields you may not read are removed
from the definition and from the records, and writes to them are rejected.
