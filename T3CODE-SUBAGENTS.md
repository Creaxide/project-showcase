# T3 Code — Subagent Instructions for Project Showcase

Read this file before delegating any work on this project. It overrides default
model selection: use sub-agents running **free models** wherever possible.

## 1. Model preference (in order)

1. **Free OpenRouter models** — first choice for all delegated work.
2. **Antigravity models** — second choice, only if listed as available by the
   capability/model discovery tools.
3. If neither is available: stop and tell the user. Do **not** silently fall
   back to a paid model or a different provider without asking.

Never guess a model ID. Discover the real IDs first:

- Call `orchestrator_capabilities` once in this thread before the first
  `delegate_task` (again only after an error or a user-named provider change).
- Use the models tool (filter to the relevant provider first) to list actual
  free OpenRouter model IDs and any Antigravity models currently offered.
- Pass the chosen ID in `target.options` / the `model` parameter of
  `delegate_task`, exactly as discovered (format `providerID/modelID`,
  with `#variant` only if the user named a variant).

Free-tier models may be rate-limited or slower. Prefer them anyway for this
internship project; batch work sensibly instead of spamming many parallel
delegations.

## 2. How to delegate

- Use `delegate_task` for sub-agent work (background agents). Do not use
  native background `Agent` for background delegation.
- Same-provider, same-model, default-settings children may use the native
  subagent tool instead — but if you must force a free OpenRouter/Antigravity
  model, that always means `delegate_task`.
- One clear task per delegation. Include in the brief: goal, relevant file
  paths, constraints from `PRD.md`, expected output. Child sessions start
  with fresh context — assume they know nothing.
- Independent units of work: delegate in parallel. Dependent work: sequential.
- Keep the main thread for integration, review, and fixes. Fix small review
  findings yourself; do not spend a delegation on trivial fixes.
- Every new review/re-check of delegated work is a new `delegate_task` with
  the brief, findings, and objections — never reuse a thread via
  `t3_thread_send` for re-review.
- Follow each running delegate's `next` instructions. Do not poll status,
  sleep, or set up watchers.
- Stop delegates you no longer need with `task_cancel` (never
  `t3_thread_interrupt` on a `childThreadId`).
- As a child/subagent yourself: do the work directly, spawn no further
  subagents unless your task explicitly says to.
- A child that completes PR work must end with:
  `PR <full URL>, head <SHA>, checks and reviews <state>`

## 3. Suggested work split (per PRD.md build order)

| Delegation | Task | Notes |
|---|---|---|
| Explore | Locate scaffold state, Supabase config, existing files | Read-only, quick |
| Build 1 | Next.js + TS + Tailwind scaffold, Supabase client, Google auth | Foundation |
| Build 2 | Submission template form + My Submissions dashboard | Depends on Build 1 |
| Build 3 | Admin review queue (approve/reject + reason) | Depends on Build 2 data model |
| Build 4 | Public home grid (search/filter/sort) + project detail | Depends on Build 3 statuses |
| Build 5 | Media uploads (images, video ≤100 MB) + YouTube embed | Can parallel with Build 4 |
| Review | Independent review delegation after each build (correctness, RLS/security, PRD compliance) | New `delegate_task` each time |

Only delegate a step if the previous step's contracts (schema, routes, types)
are settled. State those contracts explicitly in every brief.

## 4. Guardrails

- No paid models, paid services, or paid Supabase/Vercel tiers without the
  user's explicit approval in chat.
- Follow `PRD.md` exactly — locked decisions (single admin via `ADMIN_EMAIL`,
  no likes/comments, statuses pending/approved/rejected, approved edits go
  live instantly) are not up for reinterpretation by sub-agents.
- Children must not create worktrees in the shell (`git worktree add`) or in
  their prompt; checkout setup is handled by T3 orchestration.
- Report free-model limitations honestly (rate limits, timeouts) instead of
  retry-looping. If a free model fails repeatedly, hand back to the user.
- Verify delegated output in the main thread before integrating: read the
  diff/files, run typecheck/tests/build where applicable.

## 5. Handback format (main thread → user)

- What was delegated, to which model (provider/model ID), and what came back.
- Verification performed (build/tests/checks) and results.
- Anything left undone because a free model was unavailable or failed.
