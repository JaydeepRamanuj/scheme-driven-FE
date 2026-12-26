# 011. The course is served by the system it teaches

**Status:** accepted

## Context
Code pasted into documentation is wrong within a month.

## Decision
Lessons are lists of typed blocks served by `/api/course`, drawn by a block registry in the client:
the same pattern as the home screens. Code samples name a file and a region, and the server
reads the real file. A test fails if a region no longer exists.

## Consequences
Code in a lesson is always the code that is running. Region markers (`// #region name`) appear in the
source.
