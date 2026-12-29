# Repository Agent Guidance

## Start Here

- Treat this repository as fully public. Never commit secrets, private operational details, personal identifiers, or local machine paths.
- The root session (the one talking to the user) reads ignored `local-docs/plan.md` if present and follows only the current task it routes. `local-docs/archive/` is evidence, not instructions.
- Read `agent-harness/workflow.md` before non-trivial work. Independent review before committing is the default; that file defines the exceptions.

## Autonomy And Approval

- When the goal is clear, work through verification without asking. Stop and ask when a product decision is missing.
- Work on a branch for committed changes. Do not commit directly to `main`.
- Commit locally per unit of work without asking.
- Do not push, open a PR, merge, publish, deploy, submit a marketplace form, or otherwise change remote state without explicit user authorization.
- Ask every time before changing production, deleting data or work outside the task, handling secret values, starting new paid usage, or sending anything to outside parties.
- Preserve changes you did not make, and stage only your own. Before committing, check the diff for secrets, private details, generated files, and unrelated changes.
- Published packages, plugins, API consumers, and stored data depend on existing contracts and names. Preserve them unless the task explicitly changes them.
- Never submit reports, clicks, signals, or collector registrations to the public service; the CLI and MCP default to it.
- Do not stop, restart, or reuse the user's development server or Redis.

## Product Invariants

- Keep manual community reports, official provider status, and installed-client signals separate in storage, API contracts, tests, and backend aggregation.
- A presentation-only combined summary is allowed only when the source breakdown remains visible.
- Do not extend `/api/report` into automatic telemetry. Installed-client telemetry uses dedicated signal contracts and endpoints.
- Do not collect prompt text, messages, request or response bodies, headers, API keys, cookies, source files, diffs, clipboard content, exact IP addresses, account emails, machine names, or local usernames.
- If collected fields change, update the public data boundary and add focused tests in the same change.

## Code Style

- Write code that reads without leaning on comments. Show intent through names, structure, types, and tests first; comment only a constraint that code cannot express and that someone unaware of it would break, in one or two lines. The same applies to configuration and scripts. Put background and reasons in the commit message.

## Documentation Ownership

- `README.md`: product introduction, user surfaces, usage, public privacy boundary.
- `CONTRIBUTING.md`: public contributor guide.
- `docs/development.md`: setup, self-hosting, scripts, verification matrix, deployment, public API.
- `docs/architecture.md`: durable system boundaries.
- `docs/signals.md`: signal contracts, validation, privacy rules, display semantics.
- Never link ignored `local-docs/` files from public docs.

## Verification

No CI runs these checks. Before a PR, run `pnpm verify` (lint, tests, build) on the final revision, after review fixes, unless the change cannot affect code and the user accepts a narrower check. Add the checks for the changed surface from [the verification matrix](docs/development.md#verification); Redis Lua or atomic-write changes require `pnpm test:redis`. Record skipped checks and blockers explicitly.

## Commits And Pull Requests

- Use plain, user-visible or maintainer-visible commit and PR titles.
- Do not use Conventional Commit prefixes or internal phase names.
- Keep logical concerns in separate commits when they can be reviewed independently.
- PR bodies should summarize scope, verification, and privacy impact when relevant.
