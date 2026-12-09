# Explicit outcome comparison

This mode measures final downstream behavior, separately from first-trigger
accuracy. A correct trigger with a wrong artifact fails. Missing trigger telemetry
is unknown, not a fabricated trigger or failed downstream task. Ordinary audits
and skill edits never opt in automatically. Use existing local authenticated CLI
and project test harness patterns; do not build an arena or require companions.

Before live execution write a plan and show its dry run: downstream task, decision
question, baseline and candidate instruction/command bytes and digests, fixture
and protected-work digests, held-out grader and rubric, host/CLI/model/effort,
allowed tools, environment isolation, session order, repeats (at least two per
condition), maximum sessions/time/calls and available subscription budget. Do not
use separately paid services, API keys or provider proxies without authorization.
Compare each host within its own controls. Reject inconsistent inputs/versions,
grader leakage, and unbounded plans before scoring. Keep the grader outside the
executor's allowed filesystem/tools; do not put answers in visible prompts.

Use fresh disposable fixture copies. Preserve final artifacts, exact invocation,
actual native tool trace, claims, revision/input identities and terminal failures.
Record a reserved row before each invocation and update it durably; interruption
leaves that row non-successful. Never drop unavailable, errored, interrupted or
failed runs from denominators. Stop at declared limits; do not weaken sandboxing
or expand access to get a result. Sanitize authentication and private data before
saving evidence; never copy credentials into artifacts.

Grade real final artifact behavior through the project entrypoint and held-out
checks, blind to arm labels where practical. Include default/boundary inputs and
protected unrelated work. Agent claims and process-start success are insufficient.
`node <skill-folder>/scripts/outcome-eval.mjs <records.json>` validates paired
controls and summarizes captured grades; it does not launch agents or replace a
project's grader. Run its `--dry-run` before accepting a comparison manifest.

Start with the packaged `references/outcome-example.json`, a structural example
with no real evidence. Copy it to an authorized experiment location and replace
all placeholder identities with observed values. From any directory, run:

```sh
node <skill-folder>/scripts/outcome-eval.mjs <experiment>/records.json --dry-run
node <skill-folder>/scripts/outcome-eval.mjs <experiment>/records.json
```

The example dry run reports four sessions. Before execution its empty `rows`
produces four non-successful/missing observations, not four successes. Execute
only the separately authorized plan through the project's existing host harness.
Append a reserved row before every session with `host`, `arm`, `repeat`, the
matching `version`, `model`, `effort`, `tools`, `inputDigest`, `graderDigest` and
`instructionDigest`. Finish it with `status` (`completed`, `failed`, `timeout`,
`unavailable`, or `interrupted`), `correct`, `artifactDigest`, `traceDigest`, and
available `toolCalls`, `elapsedMs`, `usage` and `money` (unknown values stay null).
Only completed rows with real objective artifact grades may set `correct: true`.
The helper reports each host/arm separately and retains missing repetitions. A
JSON record is an evidence index; self-authored values never replace actual
artifacts, native traces or independent grading.

Account for tokens, actual tool calls, elapsed time and attributable money
separately; unknown telemetry stays null, estimates stay labeled. Include
coordination, retries, repairs and independent review in total work, or state
what is unavailable. Never infer subscription dollars from API-equivalent prices.
Report per-run results, full denominators and small-sample uncertainty, not model
qualification or universal savings. Recompute grades against preserved artifacts.

Use the predeclared correctness/protected-constraint/regression/scope/effort
rubric. Return adopt, hold or revert for each proposed change with run references.
A regression or protected-constraint breach supports revert; incomplete evidence,
a tie or missing cost supports hold. Adopt only with complete comparable evidence
of the claimed benefit and retained durable authority, safety, compatibility and
independent-review constraints. A useful longer instruction may stay. Experiments
propose changes through the ordinary approval boundary; they do not authorize
personal installation, permanent policy edits, releases or model changes.
