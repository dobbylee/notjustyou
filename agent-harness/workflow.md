# Workflow

## Delegation

- The root session decides scope, integrates results, and requests approvals. Only the root writes to the main working tree and `local-docs/`.
- Parallel work is the default when there are two or more independent tasks, or while waiting on long checks. The root chooses between subagents, worktrees, and separate sessions, and starts without asking.
- Do not split work that edits the same files, depends on an earlier result, or is quicker to do than to explain.
- When the user must look and answer directly, such as UI and copy choices, sign-ins, or marketplace forms, open a separate interactive session and tell the user where it is running.
- Subagents edit the main working tree unless isolated in a worktree. Isolate any subagent or separate session that writes.
- Any goal can be delegated, not only implementation. Production checks are read-only.
- State the goal, scope, base revision, acceptance checks, and what to return. Workers report back when they need an approval instead of acting.
- Workers may commit to their own worktree branch without review; when the change needs one, the root gets the independent review before integrating it.

## Worktrees

- They branch from the current `HEAD`. Uncommitted changes and ignored files are absent: commit first, put needed `local-docs/` context in the request, and never copy `.env*` files.
- Run `pnpm install --frozen-lockfile` in each. Do not symlink `node_modules`; the Turbopack build fails.
- The root runs `pnpm verify` on the integrated result, not in every worktree.

## Independent Review

Get an independent review before committing any change to production behavior or structure. Skip it only for typos, wording, simple styling, and easily reverted experiments that are not yet adopted.

Always required, regardless of size, for changes to privacy or collected fields, source separation, reporting consent or local client configuration, status computation or official status mappings, access control or rate limits, stored data or migrations, concurrency or Redis atomicity, runtime dependency upgrades, deployment, deletion, and public package, plugin, API, or MCP contracts.

Use an independent reviewer, such as the `reviewer` agent, with [the review contract](prompts/implementation-review.md). Read-only access is not enforced, so confirm that `HEAD`, the diff, and untracked files are unchanged afterwards.

If a fix changes behavior, the same reviewer checks it again; skip this for wording or formatting fixes. Finish when no valid findings remain, not on an exact phrase. Report rejected findings with reasons, and unfixed valid ones as residual risk for the user to accept. If a second re-review still finds new problems, reconsider the design before fixing more.

If no independent reviewer is available, record that limitation and review directly with the same contract. Do not describe self-review as independent review.

## Remote Boundary

Local implementation, validation, review, and commits do not authorize remote changes. After authorization, complete the requested remote workflow through final checks and confirm that the checked revision matches the delivered revision.

## Local Records

- `local-docs/plan.md` routes the active task and pending gates. Derive branch and revision state from Git.
- Keep one active task under `local-docs/tasks/` with acceptance criteria, evidence, privacy impact, blockers, and remaining work. Replace stale text.
- Archive completed notes only when their evidence remains useful; otherwise delete them. Keep durable decisions in tracked code, tests, and public docs.
- Add one line to `local-docs/lessons.md` only after a user correction, rework, or a wrongly passed check. If it recurs, prevent it with a test, script, or setting; add a rule only when that is impossible. Fix security and data risks the first time.
