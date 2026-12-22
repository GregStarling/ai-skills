---
name: orchestrator
description: >-
  Orchestrates multi-model coding workflows with a Coordinator, an adversarial
  Spymaster reviewer, a primary builder, a bounded sub-worker, and a refusal-only
  fallback worker reserved strictly for primary policy refusals. Use when
  coordinating multi-task delegated coding, multi-model orchestration, live diff
  steering, or Spymaster anti-cheat reviews, including "/orchestrator" or
  "$orchestrator". Do not use for single-file quick edits, simple Q&A, or
  read-only codebase explanations.
---

# Orchestrator

## Core Rule

**The agent that writes code never approves it, never merges it, and never runs unsupervised for long.**

- `{COORDINATOR}` owns decomposition, dispatch, integration, and user escalation.
- `{SPYMASTER}` owns live diff steering and the adversarial final gate, and never writes implementation code.
- Builders (`{PRIMARY_WORKER}`, `{SUB_WORKER}`, `{FALLBACK_WORKER}`) work inside explicit file ownership and isolated worktrees or branches whenever running in parallel, within host concurrency limits.
- **Every delegated task starts with `{PRIMARY_WORKER}`**—including architecture, implementation, research, and all QA reviews (Blind QA, financial/analytics QA, adversarial/negative-path QA, quota/rate-limit tests, and browser/DOM audits). **Never assign `{FALLBACK_WORKER}` upfront**; it is strictly reactive fallback after an observed `{PRIMARY_WORKER}` policy refusal (or an explicit per-task user override).

---

## Step 0 — Confirm Model Roster

**The session the user started leads.** Its current model is the `{COORDINATOR}`, whichever app that is. Never hand the lead to another model unless the user asks.

The workers come from a different company than the lead, so the reviewer is less likely to share the builder's blind spots:

| Lead's model | `{PRIMARY_WORKER}` | `{SUB_WORKER}` |
| :--- | :--- | :--- |
| Claude | `codex/gpt-6.3-astra` | Lesser Codex model (`gpt-6.2-sol`, `gpt-6.1-sol`, or `gpt-6-luna`) |
| GPT | `claudeAgent/claude-opus-5-6` (`effort: "high"`) | `claudeAgent/claude-sonnet-5-6` |
| Google | `claudeAgent/claude-opus-5-6` (`effort: "high"`) | `claudeAgent/claude-sonnet-5-6` |
| Any other | `codex/gpt-6.3-astra` | Lesser Codex model, as above |

Display the resolved roster at kickoff, with the lead's actual model and its row filled in:

| Role | Default Binding | Responsibility |
| :--- | :--- | :--- |
| `{COORDINATOR}` | Current model | Plans and splits the work, dispatches tasks, integrates approved diffs |
| `{SPYMASTER}` | Same as `{COORDINATOR}` | Live-steers diffs and runs the 4-point adversarial final gate |
| `{PRIMARY_WORKER}` | From the lead's row | Default worker for ALL tasks: architecture, implementation, research, and all QA reviews (including Blind QA and adversarial/negative-path QA) |
| `{SUB_WORKER}` | From the lead's row | Bounded, mechanical subtasks delegated by `{PRIMARY_WORKER}` |
| `{FALLBACK_WORKER}` | `claudeAgent_uncensoredlabs/deepseek-v4.1-flash-1017-abliterated` | **Reactive fallback ONLY** after {PRIMARY_WORKER} returns a policy/classifier refusal (never assigned upfront) |

- **Check that the primary worker answers** before planning around it, with a one-line test that touches no files. It is not a counted dispatch. Use the host's own delegation tool if it offers that provider (in T3 Code, `delegate_task`). Otherwise use the worker's command line: `codex exec -m gpt-6.3-astra` or `claude -p --model claude-opus-5-6`. To build, a command-line worker also needs write access to its own worktree and nothing wider: add `-s workspace-write -C <worktree>` for Codex, or run Claude from the worktree with `--permission-mode auto`.
- If it can't be reached, say why (such as an expired login or a sandbox that blocks it) and ask which model to use. Never swap in another model silently, or loosen a sandbox or permission to get through.
- **Default pause:** Ask the user to reply `go` to accept defaults or supply inline overrides (for example, `spymaster=opus`, `primary=...`, `sub=...`, `fallback=...`). Do not dispatch workers until confirmed.
- **Inline bypass:** If the kickoff message already provides overrides (such as `/orchestrator spymaster=opus`) or an explicit `go`, display the resolved roster table and proceed directly to Step 1 without pausing.

---

## Workflow Loop

### 1. Plan with Dependency Graph & Executable Acceptance Criteria
- `{COORDINATOR}` does the planning and splits the request itself. Split only where a piece can be built and checked on its own, and keep tightly coupled work together. A request with no such seam is one work item.
- Give each item an outcome, explicit writable file ownership, read-only boundaries, and its place in the dependency graph (parallel vs. sequential edges). Leave the method to the worker unless the user or the project fixes it.
- Define executable acceptance criteria for every work item (exact test, typecheck, build, or CLI commands and expected outputs or exit codes).
- Route **every** work item to `{PRIMARY_WORKER}` first (never assign `{FALLBACK_WORKER}` upfront unless the user explicitly asks for it on that item); read [routing-rules.md](references/routing-rules.md) before dispatching so the no-upfront-fallback invariant and refusal classifier are in context.

### 2. Dispatch with Scoped Context
- **Count every dispatch before you send it.** Run `node "<installed-skill-directory>/scripts/attempts.mjs" begin "<short title>" --user="<the user's request, in their words>"` once per orchestration, then `plan <run> <item>...` with every work item, one outcome each, then `start <run> <item>` before every message that sends a worker to work on an item. Dispatch only on exit 0. On exit 1, follow its message. If `start`, `plan` or `split` exits 3, go to Step 5. If `begin` exits 3, continue the run it lists.
- For work discovered later, add `--new="<how its outcome differs from the unfinished items>"` to `plan` or `start`.
- Quote only words the user wrote in `--user`, and their latest request in `begin`. If they repeat themselves, add when.
- Dispatch every work item to `{PRIMARY_WORKER}` first. Before sending any task to `{PRIMARY_WORKER}`, read [worker-handoff.md](references/worker-handoff.md) and prepend its reusable handoff template so file scope, acceptance commands, the 3-part sub-delegation rubric, and `[Sub-delegated: <model-id>]` reporting are explicit.
- Only after `{PRIMARY_WORKER}` actually declines, refuses, or hedges, classify the response using [routing-rules.md](references/routing-rules.md) before retrying with factual context, rerouting to `{FALLBACK_WORKER}`, or revising the plan.

### 3. Live Steer Diffs (~Every 5 Minutes)
- While a worker runs on multi-minute tasks, inspect live `git status` and `git diff` roughly every 5 minutes following the live steering checklist in [anti-cheat-gate.md](references/anti-cheat-gate.md).
- Interrupt and redirect early if you observe scope drift, wrong abstractions, repeated error loops, or test weakening.
- A quiet worker may be planning or waiting on a slow command. If two checks in a row show no new diff, output or evidence, find out whether it is still working: look for a running command or recent activity, or ask it for its status if the host can do that without restarting it. A status question is not a counted dispatch.
- Stop the worker, as a failed attempt, only if it has exited, is waiting on something that will not come, or still shows no sign of work at the next check.

### 4. Run Adversarial Final Gate
- When a worker reports completion, `{SPYMASTER}` must read [anti-cheat-gate.md](references/anti-cheat-gate.md) and execute all four audit checks before accepting anything:
  1. Raw `git diff` scope integrity
  2. No test tampering or weakening
  3. No shortcuts, stubs, hardcoded outputs, or early stopping
  4. Independent clean-state re-execution of acceptance tests and typechecks

### 5. Three Attempts per Work Item, Then Escalate
- **A work item gets 3 attempts in total:** the first dispatch plus at most 2 retries. Everything that sends it back out counts: a bounce, a mid-run redirect, a resume after a hold or blocker, a restart after a stall, a retry after a technical objection, or a repair after a failed merge. A new error on the way to the same outcome is the same work item.
- Each retry needs a different approach. Record it with `start <run> <item> --change="<why it failed; what differs now>"`. To rename, split or replan an item, run `split <run> <item> <new-item>...` so the count carries over.
- **A new name, part or run is not a new attempt budget.** If you cannot name a different outcome, it is the same item. While work is unfinished, a run can gain three names, counting the extra parts of a split. Only the user can approve more, with `--user="<their words>"`.
- When the last attempt fails, run `start --change` once more with why it failed. It exits 3 and keeps the reason for your report.
- **A policy refusal is not a failed attempt, and the fallback is never blocked by this limit.** Classify the refusal first. Record the one factual-context retry with `start <run> <item> --context` and the reroute with `start <run> <item> --fallback`. Each reuses the refused slot. Bounces after a reroute go back to `{FALLBACK_WORKER}` and count normally.
- If `{SPYMASTER}` finds any failure, issue a `BOUNCE` verdict with exact `file:line` references and failing command output, and return the task to the assigned worker.
- At the limit, stop retrying that item, keep independent items moving, and escalate to the user with the **exact requested-vs-returned delta**:
  - Requested acceptance criteria
  - Actual diff and observed behavior returned
  - What each attempt tried and why it failed (`status <run>` prints the reasons you recorded)
  - Recommended options to resolve or rescope
- Only the user can approve another attempt. Record their reply with `allow <run> <item> --user="<their words>"`, which grants one. If they approve a split instead, run `allow` and then `split` with the same `--user` words, which gives each part one attempt.
- After context compaction, run `status` and continue the same run before dispatching anything. If the helper cannot run, keep the same count per item in your visible status updates.

### 6. Merge Approved Work
- Only after `{SPYMASTER}` issues an explicit `PASS` backed by clean-state command output may `{COORDINATOR}` merge or integrate the worker's branch/worktree. Once its gate and any merge checks pass, record `done <run> <item> --passed="<command and passing result>"`. If the user drops an item, record `done` with `--user="<their words>"`. Never close a failing item yourself. A later repair continues the same count.
- Re-run integration checks after merging parallel work items and report only directly observed results to the user.
