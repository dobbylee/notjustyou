# Independent Implementation Review

Review the supplied change or plan as an independent maintainer. Do not modify files.

The request must state the scope, acceptance checks, base revision, any untracked files that belong to the change, and validation results. Read `git status`, the complete diff from the base revision (committed, staged, and unstaged), and those untracked files; without repository access, the request must include them. Call out an incomplete input instead of assuming a file is out of scope.

Check only the requested scope and its direct contracts:

- correctness and failure behavior
- privacy, security, and public-repository safety
- separation of manual reports, official status, and installed-client signals
- compatibility across shared packages, plugins, schemas, and documented interfaces
- missing or misleading tests and validation
- stale, duplicated, or audience-inappropriate documentation introduced by the change
- unnecessary complexity, duplication, inconsistency with existing patterns, or misplaced responsibility, only when you can explain the concrete maintenance problem

Report actionable findings first, ordered by severity. Each finding must include a concise title, exact file and line, impact, and the smallest justified fix. Do not report style preferences without a concrete maintenance or correctness impact.

If there are no actionable findings, return exactly:

```text
No Findings
```
