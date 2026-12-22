# Catchup and Debug

Catchup changed on 2026-12-21: see [Catchup now syncs](#catchup-now-syncs). The
plan and the read-only exercise below describe the earlier version.

## Plan and acceptance

Migrate [Catchup](https://github.com/GregStarling/claude-commands/blob/d5babaa934f80fe00a5dad7ccc88f708c67f5ca9/plugins/starling-commands/commands/catchup.md)
and [Repro](https://github.com/GregStarling/claude-commands/blob/d5babaa934f80fe00a5dad7ccc88f708c67f5ca9/plugins/starling-commands/commands/repro.md)
into portable independent consumer skills. Repro becomes **Debug**, with no
`repro` alias. Preserve the existing CTO, Delegate, and Ship behavior.

1. Catchup gives a bounded read-only briefing. Handle local-only repositories,
   absent upstreams, detached HEAD, stale refs, and unavailable provider reads.
   Check existing records without editing them or inventing a last-visit time.
2. Debug establishes a faithful reproduction before repairing production code,
   verifies the correction and surrounding behavior, and preserves unrelated work.
   Continue evidence-led diagnosis for intermittent/environment-specific bugs;
   distinguish missing evidence and incomplete verification from a verified fix.
3. Honor diagnosis-only and publishing limits. Keep companion skills optional,
   with Delegate responsible for routing/review and CTO for its outer plan.
4. Package each as SKILL.md, README, and host metadata, without new dependencies
   or provider-specific runtime scripts. Expand the marketing README, catalog,
   installation commands, and migration guidance to cover all five skills.
5. Validate isolated installations for both hosts, full repository checks,
   independent behavior exercises, and a fresh final review. Extend the existing
   public collection PR; do not retire the old repo or alter personal installs.

## Validation

- Skill Creator frontmatter/scaffold validation passed for both skills.
- Repository suite: 913 tests passed, 3 existing skips, 49 test files.
- Typecheck, build, portable packaging/reference closure, routing-pack publication,
  documentation links, and whitespace checks passed.
- Skills CLI installed Catchup alone, Debug alone, and all five consumer skills
  into disposable projects for Codex and Claude Code. All installed files matched
  the source bytes. No personal install or saved setting was changed.
- CTO, Delegate, and Ship folders are unchanged by this addition.

### Catchup execution

A fresh evaluator applied Catchup to two local fixtures. The first had staged,
unstaged, and untracked work, a stash, a conflicting CTO ledger, and remote state
newer than the cached tracking ref. The second had no remote, upstream, or task
tracking. The briefs identified the relevant work and uncertainty, used a remote
SHA read without fetching, and labeled the local-only next step as inferred.
SHA-256 inventories including Git metadata remained identical: 48 files in the
first fixture and 28 in the second. Verdict: PASS, no repair required.

### Debug execution

An independent evaluator applied Debug to a small CLI that ignored a zero retry
count. It captured the wrong CLI output, then ran five tests against unchanged
production files with four assertion failures covering the CLI, client, and
string/integer zero cases. Production-file hashes confirmed the failing checks
preceded the correction.

The evaluator fixed the shared helper's treatment of zero as a missing value.
All five tests then passed; CLI and client smoke checks confirmed zero, default,
and positive counts. HEAD, index bytes, staged diff, and unrelated draft contents
remained unchanged. No commit or publication occurred. Verdict: PASS, no repair
required in the skill.

Two additional simulations covered a diagnosis-only production timeout without
environment access and a test blocked at import by a missing dependency. The
evaluator distinguished hypotheses/setup failures from reproduced behavior and
withheld a fix or resolution claim. These simulations were not live experiments.

Local fixtures and scenario simulations do not establish production-environment
or provider-backed validation.

## Catchup now syncs

`/catchup` used to refuse to fetch and reported only the checked-out branch. It
now runs `scripts/ready.mjs`, which replaces `snapshot.mjs`.

| | Before | Now |
| --- | --- | --- |
| Sync | never | fetch, then fast-forward the current branch only |
| Read-only | always | `/catchup look` |
| Covers | the current branch, stashes | every local branch, worktree and stash |
| Answer | five fixed lines | at most six, empty ones left out |
| Tidying | none | exact commands, run only after a yes |

Rules the script holds to:

- **Nothing local is lost.** No stash, rebase, switch, prune, hook or automatic
  clean-up. `--no-overwrite-ignore` is required: without it Git replaces an
  ignored file such as `.env` when an incoming commit adds one. A fetch setting
  that writes outside `refs/remotes` is refused. Two cases Git itself lets through
  are held: an incoming file or link at or above a filled submodule folder, which
  Git would delete with any edits in it, and a branch that a second worktree also
  has checked out, which would then seem to undo the new commits.
- **Pushed means the remote still has it.** Because nothing is pruned, a deleted
  remote branch leaves its old ref behind. After fetching, the script asks the
  remote which refs are stale and ignores those. `look` cannot ask, so it says
  "pushed as of the last fetch".
- **No project code runs.** Hook files, hooks defined in Git settings, the file
  monitor and custom merge drivers are off. A file with a custom driver counts as
  a conflict in a test merge. Git's own content filters, such as LFS, still run.
- **Landed means still in main.** A test merge must leave main unchanged. For a
  branch whose commits are already in main, its change is applied again to notice
  a later revert. Matching patches only ever move a branch to CHECK. Commits that
  cancel out, conflicts, errors and an old Git also give CHECK, as does a custom
  merge rule on a branch that is not yet merged.
- **A worktree is offered for removal** only when it is unlocked, idle for a day,
  has no edits, hidden edits, irreplaceable ignored files or unlanded commits.

Records come from handoff, todo, next, status, plan and notes files in the project
folder, `.cto/ledger.md`, `.checklists`, and any Markdown or text file Git does not
ignore that has a `Resume here` heading, which is where CTO puts its resume note.
They are listed as recorded and not checked. If none can be read, it says so.

Known limits:

- A merged branch that was reverted, and whose same lines were then edited
  again, reads as merged. Its commits remain in main's history.
- Squash-landed detection ignores work that was added and undone inside the
  branch, unless the whole branch cancels out. That delete needs its own yes.
- A branch of several commits that was fast-forwarded into main and has no reflog
  is checked for a revert of its last commit only.
- Ignored folders such as `build` or `dist` count as rebuildable whatever they
  hold. The tidy line names the ones that removal would delete.
- Pull requests are read from `origin` only. If that is a personal fork, "none"
  says nothing about the parent repository.
- Remote-only branches are not listed. CI covers the 40 most recent runs on main.
- An incoming submodule at a path where an untracked folder already exists leaves
  the files alone, but Git stops listing them as untracked. The sync line says the
  list of uncommitted files changed.
- A resume note in an ignored file is found only in the project folder, and only
  if the file has one of the names above.
- A test merge can refresh the timestamp of an object Git already stores. It adds
  no object to the repository.

`test/skills/catchup-snapshot.test.ts` covers these on disposable repositories,
including edits, untracked and ignored files in the way, divergence, detached
HEAD, a second worktree, unfinished merges, no upstream, no remote, an unreachable remote, a deleted
remote branch, merge drivers and hooks with side effects, submodules, landed,
squash-landed, reverted and edited branches, and hostile names. GitHub answers
are simulated. No agent run of the new instructions has been recorded yet.
