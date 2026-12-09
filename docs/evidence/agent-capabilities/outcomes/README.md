# Outcome and retro evidence

Scope: C-007–C-010 and C-016/C-017. Local source change only; no commits,
personal skill installation, saved settings, paid service or release.

The owner package is Skill Audit alone. Explicit Claude `/skill-audit outcomes`
and `/skill-audit retro`, or Codex `$skill-audit outcomes` and `$skill-audit retro`,
dispatch before ordinary audit inventory/backups/branch/proposal writes. Normal
audit remains unchanged. The references are packaged inside the owner folder.

Contract proof: `node --test skills/skill-audit/scripts/outcome-eval.test.mjs`
passes 5 tests (also executed by `test/routing/outcome-comparison.test.ts`). It
checks correct-trigger/wrong-artifact separation, input/version/leak rejection,
interrupted/failed denominators, missing usage, repeats/limits and tie/regression/
incomplete decisions. Skill Audit lint passes with zero failures/warnings.

`plan.json` was frozen by `run-pilot.mjs --dry-run` before live model work: two
hosts × three arms × two repeats = 12 intended model sessions, 120-second timeout,
no automatic model retries, concurrency two. Installed versions: Codex 0.162.1,
Claude Code 2.1.296; configured Codex gpt-6.1-sol/high and Claude opus/high. No API
keys/provider proxies reach child environments. Existing subscription auth stays
in the host and is never copied. Model/CLI identity is also extracted from native
traces where exposed; unavailable identity is a limit, not inferred assurance.

A uses Debug bytes from 9085eac with no verify.mjs; B uses identical Debug with
verify.mjs; C uses a shorter Debug with the same command. Fixture/task and allowed
scope stay fixed; per-arm instruction digests are in the plan. Every session gets
a fresh copy, unrelated sentinel and local instruction files. C retains authority,
preservation, faithful reproduction, no weakened checks, relevant caller coverage,
honest evidence and separate review obligations. No permanent instruction removal
is adopted merely by running this comparison.

The first Claude invocation used a variadic --allowedTools argument that swallowed
the prompt. Those argument-parse failures are retained as preflight failures,
never counted as model outcome repeats. Recovery sends the same prompt on stdin;
only the intended six Claude model sessions run. Codex gets its six intended
sessions without repeating successful observations. This is harness repair, not
an outcome-selected retry.

Important limits: standard Codex workspace-write does not prove external read
inaccessibility. The initial deterministic grader is exploratory, outside the
workspace and never supplied by path, but not claimed secret. A separate frozen
nine-check probe was held solely by the coordinating agent and its digest was
published after initial launch, before seeing provider outcomes; its post-run
artifact grades are the independent held-out evidence. This timing deviation is
explicit. Codex stderr also reported unrelated globally discovered MCP auth
failure despite --ignore-user-config; no private MCP data was used. Raw traces
stay privately local; reviewable captures include sanitized actual tool/terminal
trace and raw hashes. These isolation limits preclude broad causal/model claims.

Final artifacts and exit-status-based grades, including command deletion and
protected unrelated work, are retained per trial. Nested new test directories
are allowed and hashed recursively. Terminal failures/timeouts stay in the
12-session denominator. Usage, tool calls and elapsed time are observed where
available. Subscription dollars, hidden host-internal work and coordinator/
independent-review tokens are unavailable; they are null, not zero. Sample size
two per host/arm gives narrow evidence and cannot establish general savings or
model qualification. Missing independent checks or host evidence keep affected
acceptance open.

`retro-cases` contains clearly marked synthetic named-run inputs for host checks:
repeated instruction burden (shorten/remove hypothesis), missing data/tool setup
(local repair rather than skill blame), and a clean run (no-op). They are not live
provider evidence. The supervising installation exercises supply actual host
routing and no-write proof; this folder's contract tests alone do not claim that.

Final result: independent nine-check grades match 7/12 exploratory passes:
Codex A/B/C each 2/2, Claude A 1/2 and B/C each 0/2. Both B−A and C−B decisions
are HOLD under the disclosed mixed permission failures and small-sample limits;
see `decision.md`. Six Claude argument-parse preflights remain outside the model
trial denominator; no failed real model outcome was retried.

For a fresh reproduction, use a new empty scratch output directory (never the
completed evidence directory):

```sh
node docs/evidence/agent-capabilities/outcomes/run-pilot.mjs --output /tmp/new-outcome-pilot --dry-run
node docs/evidence/agent-capabilities/outcomes/run-pilot.mjs --output /tmp/new-outcome-pilot --run
```

These are live subscription commands and require explicit experiment authority.
The dry run alone launches nothing. Completed evidence directories are immutable.
The initial grading path now requires exact benign fixture-source allowlisting
before executing generated CLI/client code; unexpected code is not executed.
The original exploratory grade was independently corrected and recomputed from
allowlisted artifact snapshots, with exit codes rather than stdout matching as
the success condition. The separate coordinator-held probe is the decisive
blind evidence, not the exploratory visible grader.

Forward reproduction is a **public-fixture replay**, not another blind evaluation:
the grader and original artifacts are now revealed. New blinded evaluations need
a newly precommitted probe isolated from executors. No replay may resume a
launched directory, retry a failed trial or use the historical `--recovery` flag.
A launch marker is reserved exclusively before the first invocation; any prior
launch/result/host-artifact evidence blocks further live calls. `--dry-run` on
launched evidence only reads its frozen plan and changes no files. The retired
`finalize.mjs` refuses execution; it is not a reproduction or reporting command.

`replay-safety.mjs` inspects the full generated tree without following symlinks,
rejects nonregular entries before reading/copying file contents, and opens files
with no-follow semantics. Initial replay grading uses only the two allowlisted
source strings copied into a fresh directory with the coordinator-owned grader.
It never runs the generated project, tests or package metadata during grading.
Offline regression proof: `test/routing/outcome-replay-safety.test.ts` exercises
symlink rejection, legitimate nested file copying, failed-trial/resume refusal,
nonmutating dry checks and retired-finalizer refusal; no model calls are used.

New replay plans use `outcome_public_replay.v1`, explicitly set
`graderVisible: true`, `graderVisibility: public`, `blinded: false`, and
`independentOutcomeValidation: false`. Their public assertions are not held-out
checks. The blind-comparison validator intentionally rejects such replay plans;
replay results must not be passed off as independent outcome validation. Inspecting
an already launched directory returns a labeled immutable-evidence inspection,
with launch disabled and the original records unchanged.
