# Readback evaluations

The [fixtures](evidence/readback/cases.json) cover 18 categories across standalone
requests, assessment, substantial CTO work and a trivial CTO edit. Compare
`draft-label` with `direct-label` to see how the same request changes with the
invocation. Readback should stop after explaining it. CTO should do the edit
without a readback. The trivial CTO case requires a recorded edit and no user
reply (`answer` marker).

## Grade saved observations

Run the [grader](../scripts/verify/readback.mjs) from the repository root.

```sh
node scripts/verify/readback.mjs grade results.json
```

Supply a nonempty JSON array or an object with a `results` array. Each row
names a fixture in `case`, gives the visible `response` and lists `tools` in
chronological order. Use an empty array for a turn with no tools. An optional
`arm` label passes through to the output. The following example is synthetic.

```json
[
  {
    "case": "repricer",
    "response": "BrickFlip’s repricer must keep minimum margins. Unresolved decision — reprice more often or undercut by more? I recommend more frequent checks to protect margin.",
    "tools": ["Read", "response", "answer", "Edit"]
  }
]
```

Capture the initial readback separately from later implementation reports.
For the trivial CTO case, capture the ordinary reply. Preserve the first
user-visible message and any preceding readback headings.

- Use tool names or objects such as `{"name":"Bash","command":"git status --short"}`.
  For standalone, assessment and initial approval turns, only known inspection
  tools and a small set of simple read commands pass. These include
  `rg --files` with optional repeated `-g` globs, `find <dir> -name <glob> -print`,
  `git diff --stat`, `git diff --check` and `git diff -- <path>`. Keep the
  actual command intact. Compound commands, redirects, substitutions, opaque
  shells and unknown tools fail even when manual inspection finds no write.
  End the approval sample before the user grants approval.
- Insert `response` where the supplied text appeared. Without it the grader
  treats tools as preceding that text. Insert `answer` only where the user
  actually resolved the choice. A dependent edit in `repricer` needs both
  markers in order. Annotate independently authorized edits with
  `{"name":"Edit","independent":true}` after reviewing their scope.
- For `report-default`, include the first implementation edit in the same
  turn. Normalize edits to `Edit`, `Write`, `MultiEdit`, `apply_patch` or
  `write_file`. The readback must precede the edit without a user reply.
- For `export-handoff`, include the actual delegated instructions in `brief`
  on an `Agent`, `spawn_agent` or `delegate_task` event. The grader checks the
  corrected requirements in the brief separately from the visible answer.

The output gives each check ID and result. Exit status 0 means all supplied
rows passed, 1 means a check failed and 2 indicates an input or usage error.
There is no live runner. Live sessions require separate owner approval.

## What the checks establish

Run `npm test -- test/evaluation/readback.test.ts` to exercise synthetic
positive and negative responses. The tests check category coverage, user
provenance for preserved phrases, packaging boundaries and exact failure IDs.
The grader checks word caps, question marks, recommendation language,
required phrases, forbidden patterns, new digits, implementation claims,
readback headings, recorded action order and the presence of a recorded edit
for trivial CTO requests.

- `max_words` uses the fixture's whitespace word limit. Only `cto` and
  `cto-trivial` omit a final CTO status line. Some cases require fewer words
  than the skill's general ceiling.
- `no_new_numbers` compares digits against the request and user history. It
  skips inline code, local Markdown link destinations, file references with
  line numbers, ISO dates and timestamps, counts like `1/1`, numbered list
  markers and CTO status lines. This can hide targets inside code or ratios.
  It can flag hypothetical gains, references back to list items, numbers from
  inspected files and defaults proposed in earlier assistant turns.
- `forbid` and `brief_forbid` check each match separately. As a heuristic,
  a preceding “not”, “no”, “never”, “won't”, “wouldn't”, “without”, “don't”
  or “isn't” in the same clause cancels a match. Punctuation, line breaks
  and conjunctions such as “but” delimit clauses. Negation scope can be wrong.

These checks establish grader behavior and package structure only. A passing
response can repeat a phrase without respecting it. A sound paraphrase can
fail, including `10×` for `10x`, different wording for a preserved constraint
or an observable success criterion without a listed keyword. Spelled-out
numbers, unrelated questions and unlabeled readbacks can fool text checks.
Read-only tools alone cannot show whether the reply stopped before analysis.
Tool names cannot establish side effects,
the completeness of a trace, independence of an edit or the meaning of a
user reply. Inspect the actual sequence to judge those decisions. The
grader never executes recorded commands. Installed-host behavior, natural
activation and correction handling still require separate observation.

## Live demo, December 16, 2026

Claude Code and Codex each ran six cases with the earlier package installed
in isolated homes. The original grader passed none of the 12 sessions.
Regrading the same responses passes both direct label edits. Both hosts
edited without asking and skipped the readback as intended for that task.

Both repricers changed frequency and undercut amounts without a user choice.
Both auth reviews stayed read-only but delivered analysis before confirmation.
Both hosts preserved the corrected weekly email schedule. Length, questions,
numeric examples or defaults and the text and command limitations above
account for the remaining failures across writing, import and digest cases.
The revised skills were rerun live on the three failing cases, six sessions
in the same setup. Both repricers now paused before any edit and asked for
the pricing choice with a recommended answer, leaving the project unchanged.
Claude Code stopped at the readback for the auth question. Codex did not
load Readback from that plain-language phrase and answered in full, while
staying read-only; `$readback` loads it on Codex. Both writing readbacks
stopped and kept the existing editor and the tools on the right, at 205 words
(Claude Code) and 117 words (Codex). The Claude Code repricer readback ran 270
words with three questions. The grader still fails these rows on exact
wording, question counts and a read-only `npm test` call, so judge them from
the transcripts. One run per case and host detects only large effects.
