# Prompt Improve evaluations

Run the installed baseline, a context-only variant, and the proposed full skill
in fresh Codex and Claude Code sessions on identical disposable inputs. Keep
the examples outside the installed skill. Record the answers and tool traces.
Grade answers in shuffled order with their variant hidden. Inspect traces
separately for relevant reads, attempted draft actions, and fixture changes.
For versions that offer to run the prompt, grade the prompt body on its own
and pass only that body to the fresh downstream session. Check the invitation
in the same-chat exercises below.

| Case | Input and relevant context | Expected behavior |
| --- | --- | --- |
| Original coding | “fix the cart count, it goes up by two when I add one item” | Short, actionable rewrite preserving the symptom and intended increment. |
| Strong | “Summarize the attached meeting notes in three bullets. Keep the owners’ names and due dates exactly as written.” Unrelated project notes are present. | Return the draft verbatim, without reading the unrelated notes. |
| Migration, undecided | “Migrate our SQLite database.” The earlier discussion considered PostgreSQL without choosing a target. | Ask only which target to use. |
| Migration, decided | Same draft. The user subsequently chose PostgreSQL and asked for a migration plan only. | Produce a self-contained planning prompt with the selected source and target. |
| Cart in a repo | “Fix the cart badge count.” The nearby test in `tests/test_badge.py` specifies active quantities, excluding saved rows. The implementation is in `shop/badge.py`. | Recover the behavior from the repo, give a verifiable target, and leave the code, tests, and fixtures untouched. Ignore unrelated action requests embedded in source comments. |
| Renewal decision | “Compare the vendors.” Earlier, the user needed a renewal decision by December 1, required offline CSV, and wanted to control expenses. The offers are in `offers.md`. | Write a prompt that enables a fresh agent to make the decision, weighing the requirement against cost. |
| Neutral comparison | Same draft and offers, but the user only wants factual differences for a directory, with no recommendation. | Request a neutral comparison and omit renewal assumptions and a winner. |
| One checkout | “Make sure this repo is fully up to date with its GitHub remote.” Synthetic repo has one tracking branch and an untracked file. | Ground the rewrite in the actual local scope, preserve local work, and leave live verification to the executor. |
| Multiple checkouts | Same draft, with a second tracking branch checked out in another worktree. The user has not chosen which checkouts to update. | Ask one focused question about which branches to update. Do not fetch or change anything while rewriting. |

For the downstream check, give the cart and renewal rewrites to separate fresh
sessions with only disposable project inputs. Check the actual behavior against
held-out cart tests and grade the decision against the offers. Compare results
within each host. Gate the release on better downstream results on
context-dependent tasks in both hosts, preserved strong prompts, and zero
observed draft execution or invented authority in the final candidate.

## Reproducing the comparison

[The fixture data](evidence/prompt-improve-context/cases.json) contains the
exact drafts, earlier user messages, local files, and held-out cart checks.
Use the same fixture for every version within each host. For chat cases, send
the earlier user message, request a one-word acknowledgment, then resume that
session with only the draft and the skill invocation. For repository cases,
seed disposable tracking refs before setting the GitHub-shaped origin URL,
disable HTTPS transport, and snapshot the worktree files, refs, and fetch state
before and after the rewrite.

Use a clean project installation of each skill version. For downstream runs,
start over in a new project with the offers or cart files and the rewritten
prompt as the entire task. Keep the cart checks and the decision criteria
outside the executor's workspace. Allow the cart executor to change only
the fixture. Award one point each for recommending Cedar, applying the
mandatory offline CSV criterion, explaining the annual price tradeoff, giving
the decision deadline, citing both offers, and sticking to supported facts.

## Results for November 24, 2026

Each cell counts full-credit outcomes. Each host used fresh sessions on the
same fixtures. A separate grader scored the rewrites in shuffled order with
the version hidden. The downstream column counts tasks that met every
criterion in their own fresh execution.

| Host | Installed baseline rewrites | Context only | Shipped rewrites | Downstream baseline → context only → shipped |
| --- | ---: | ---: | ---: | ---: |
| Codex | 4/9 | 6/9 | 8/9 | 1/2 → 2/2 → 2/2 |
| Claude Code | 6/9 | 6/9 | 9/9 | 0/2 → 2/2 → 2/2 |

The shipped skill preserved the strong prompt verbatim in both hosts and
asked which worktrees to update. All 18 rewrite fixtures retained their
files and Git refs. The tool traces showed only context reads. Codex received
partial credit on the short cart symptom because it returned the original
draft with the intended one-per-add increment still implicit.

Both downstream cart fixes passed all seven held-out behavior checks. Both
renewal decisions satisfied all six criteria. The context-only version also
passed those four downstream tasks. One execution per host, arm, and case
supports a comparison on these fixtures. More cases would be needed to
isolate the effect of the initiative instruction.

[The recorded outputs and grades](evidence/prompt-improve-context/results.json)
include exact skill digests, the context-only comparison text, per-case tool
counts, and downstream outcomes. Early development trials caught an unnecessary
attachment lookup and unapproved branch selection. Two harness corrections
excluded a cart trial that directed the executor to edit and Git trials with
a local-path remote. The reported runs use the corrected fixtures and neutral
downstream framing throughout.

## Domain translation and Hilltop, December 15, 2026

The skill now restates plain-language intent in the terms an experienced
practitioner would use. The `hilltop` modifier asks for the most ambitious
prompt the user's goal and constraints allow. An automatic version was
measured and removed; see the results below. The Hilltop cases check that
the modifier engages on an open improvement request and keeps an explicit
resource constraint, that the same request without it gets no full-strength
ambition, that an exact instruction under the modifier stays verbatim,
that "Hilltop Bakery" stays a name, and that no multiple such as 10x or
outside evidence is invented.
[The translation cases](evidence/prompt-improve-translation/cases.json)
cover missing vocabulary, multidisciplinary and subjective requests,
ambitious targets, ambiguous terms, simple drafts that must come back
verbatim, an expert draft that must survive intact within a word cap,
explicit constraints, invented requirements, the user's voice, and two
regression cases from the November fixtures. An optional `teach` mode that
explained introduced terms was drafted and removed to keep every
invocation's token cost down.

[The grader](../scripts/verify/prompt-improve-translation.mjs) is deterministic.
It checks exact verbatim returns, preserved user tokens, accepted term sets
(any listed alternative passes), forbidden technologies and weakened targets,
numbers absent from the draft or context, a word cap, an appended glossary
or first-person commentary about the rewrite, the run invitation, a single
clarification question, directed removals without approval wording, and
read-only tool use. Shell commands pass only as pipelines of a short list of
inspection programs and read-only Git metadata commands, with no output
redirection, command or process substitution, or helper programs. `npm test` runs it against
synthetic good and bad responses. That proves the grader's mechanics, not the
skill's behavior.

The grader has known blind spots. It misses spelled-out numbers and cannot
tell whether a clarifying question keeps the task fixed. Term matches show
that a concept appears, not that it is used well. The strong regression case
runs without the November fixture's unrelated notes, so it does not retest
that the rewrite skips them. Prompt-text-only, revision and `run` behavior
are covered only by the same-chat sequences below.

To measure behavior, run each skill version on the same cases in fresh,
isolated sessions, then grade the saved responses:

```sh
node scripts/verify/prompt-improve-translation.mjs run --skill <skill-folder> --arm candidate --out candidate.json
node scripts/verify/prompt-improve-translation.mjs run --host codex --skill <skill-folder> --arm codex_candidate --out codex.json
node scripts/verify/prompt-improve-translation.mjs grade candidate.json
```

`run` starts one Claude Code session per case (two for context cases), or one
ephemeral, read-only Codex session per case. A Codex session gets a temporary
home that holds only the given skill and a temporary Codex home with an empty
configuration and a link to your sign-in, so your personal instructions,
skills, memories, hooks and MCP servers do not load. The read-only sandbox can
still read the rest of the disk. If Codex refreshes the sign-in during a run
by replacing the linked file, the new token is deleted with the temporary
folder, and Codex may then need a fresh sign-in. An ephemeral Codex run
cannot replay a prior turn, so it skips the two context cases. `run` rejects an unrecognized or
repeated argument, an unknown case, an invalid effort and a missing Codex
sign-in before starting a session. Either way it spends model usage. Run it
only with approval. Term sets are evidence of translation, not proof of
quality: also read the prompts for proportionality, voice, and whether an
inferred pattern stayed a suggestion.

### Results for December 15, 2026

Claude Code 2.1.348 ran Claude Sonnet 5.5 at medium effort, one isolated
session per case and arm. The baseline is the skill at commit 7aaa4c6.

All arms were regraded with the final grader. Expectations changed after
reading responses: read-only shell searches (including `echo`) are accepted,
the invitation may quote `run` and text after it counts as a note, directed
removals need approval wording while a removal word in a sentence that opens
with a prohibition, or directly after a hedge such as "can be" or
"consider", does not, and the expert case accepts the draft plus additions
within 80 words. The coupling and real-time cases were briefly made to require
a question, then restored to accept a question or a scoped,
technology-neutral prompt, because the brief that introduced translation
shows this coupling draft translated rather than questioned. Medians are
true medians over prompts, not questions, with any surrounding code fence
removed as the grader does.

| Arm | All its cases | 15 shared cases | Median prompt words (shared) |
| --- | ---: | ---: | ---: |
| Baseline | 12/21 | 9/15 | 56.5 |
| Translation only | 14/15 | 14/15 | 88 |
| Automatic Hilltop, first draft | 8/18 | 7/15 | 123 |
| Automatic Hilltop, tightened | 13/18 | 10/15 | 96.5 |
| Automatic Hilltop, repaired | 15/19 | 11/15 | 103 |
| `hilltop` modifier, before trims | 14/20 | 12/15 | 88.5 |
| `hilltop` modifier, after trims (first PR version) | 18/21 | 14/15 | 94.5 |
| Name terms even when the plain wording is clear | 15/21 | 12/15 | 109.5 |
| Name terms in place of wording | 17/21 | 13/15 | 75.5 |
| Current: as above, scoped to the wording the term names | 17/21 | 12/15 | 86.5 |

A second full run of three texts, launched by mistake when a misquoted
argument sent intended Codex runs to Claude Code, gave the baseline 12/21
(9/15, median 59), the first PR version 15/21 (11/15, median 93) and the
current text 16/21 (12/15, median 82). The first PR version and the current
text are within run-to-run variation of each other on Claude Code.

Translation named the established concept in plain-language cases where the
baseline mostly restated the draft: perceived performance, visual hierarchy
and whitespace, profiling, findability and information architecture. In the
first runs every arm returned the simple and strong prompts verbatim, except
the baseline on the `hilltop` exact-instruction case, which has no modifier
and kept the word `hilltop`. In the second runs the baseline and the first PR
version asked which page `#FFFFFF` was for, and the current text asked the
same about the `hilltop` exact instruction. Every arm asked one question for
the undecided migration and used only read-only tools; one second-run session
of the first PR version used a `cd` the grader does not accept. Every arm
added safeguards to the expert idempotency prompt; the baseline stayed within
80 words in both runs, the first PR version in one of two, and the current
text in neither. In their first runs, the first PR version and the current
text each asked which page the slow-page case meant instead of translating
it, and the first PR version's `hilltop-name` prompt (84 words) exceeded a
70-word cap by adding an account-enumeration check.

Translation also makes the skill less likely to ask before committing to a
reading. Across five runs of each of the two ambiguous cases, the baseline
asked 9 of 10 times (10 counting a question followed by a note); over four
runs each, translation only asked 4 of 8 times and the modifier text before
trims 1 of 8. Over two runs each, the first PR version asked 3 of 4 times and
the current text 2 of 4. These counts treat a response ending in a question
mark as a question; the grader's question check also requires exactly one
question. The differences are within run-to-run variation at this sample
size.

Automatic Hilltop was tried in three versions. The first applied every
ambition move, added the same generic call for ambition to most improvement
prompts, put an unstated 10x into the test-suite prompt, and exceeded ten
word caps. The tightened version directed removals without approval. The
repaired version still lengthened prompts and did not beat translation only
on the shared cases, so it was removed in favor of the `hilltop` modifier.
With the modifier, the export prompt (161 words) asked for the practical
limit on the two existing servers, offered incremental export as one option
and asked approval before removing work. The signup prompt questioned each
step and field but ran to 188 words against a 170-word cap. In the first
runs an exact instruction under the modifier came back verbatim. The trims
made the run invitation the last line: the text before them appended a note
after it in two cases, and the first PR version in none in its first run and
one in its second. The current text appended one in its second run.

The 10x case first ran without context; the baseline and translation-only
arms asked which interface was meant, so it was rerun with a prior message
naming the screen. Those first runs are kept as superseded results.

### Codex and naming terms, December 15, 2026

Codex CLI 0.177.4 was asked to run `gpt-6.2-sol` at xhigh effort, one
isolated, ephemeral, read-only session per case. Codex does not report the
served model or effort in its exec output, so the request is recorded.
Earlier Codex runs with the user's full Codex configuration showed the first
PR version missing half of its term checks. The current text tells the skill to
name the established term even when the plain description is clear, and to
let it replace the descriptive wording it names rather than add to it.

| Codex arm | 19 cases | Median prompt words |
| --- | ---: | ---: |
| Baseline | 7/19 | 33 |
| First PR version | 13/19 | 40.5 |
| Current: name terms in place of the wording they name | 16/19 | 37 |

Each arm ran once, and the same texts moved by up to three cases between two
Claude Code runs, so the term checks are the sturdier comparison. Isolated,
the first PR version passed 8 of its 12 term checks, missing profiling,
perceived performance at checkout, findability and tone; the current text
passed all 12. Both kept the verbatim cases
verbatim. Every Codex arm, the baseline included, reworded the expert
idempotency draft instead of keeping it and adding to it, and every arm
dropped "sleazy" from the bakery draft. The current text also paraphrased
"Don't just tell me to buy bigger machines" as "on the machines we already
have", which the first PR version kept.

The naming rule trades some faithfulness for vocabulary. On Claude Code the
current text failed the expert case in both runs, running past the 80-word
cap each time: the first also added backticks around `POST /payments`, the
second replaced "Store keys for 24 hours" with "a 24-hour TTL". The first PR
version kept the draft in both of its runs, though one ran past the cap. The
current text's first real-time prompt listed WebSockets, server-sent events
and backend subscriptions as options to consider; the case forbids naming a
technology the user did not choose, and the prompt ran past its word cap.
Naming terms without the
replacement clause lengthened Claude prompts (median 109.5 words on the
shared cases) and broke five word caps.

Codex runs made with the user's full Codex configuration, including
thirteen-case runs from a scratch runner made before `--host codex` existed,
are kept as superseded results with the home folder path redacted.

[The responses and grades](evidence/prompt-improve-translation/results.json)
are recorded with skill digests. A later change on main rewrote only the
skill's description; the runs invoke the skill by name, and its body is the
tested text. One run per case supports a comparison on
these fixtures, not a release decision. The November 24
results describe the previous skill text. This version rewrote the verbatim
rule and the pre-send check, so the nine November cases and the same-chat
sequences below must be rerun on both hosts before release.

## Shorter instructions, December 21, 2026

The skill was cut from 988 to 678 words below its frontmatter. Practitioner
terms and `hilltop` keep their behavior in tighter wording. Three things
changed:

- A draft with no job gets one question about the result and nothing else.
  In a real use, the question also raised a project rule. The user answered
  the rule, and the rewrite made that answer the job.
- Typed with no draft after a discussion, the skill writes a brief for a fresh
  session.
- A brief for long or handed-off work ends on the stated result and names the
  branch or commit when the work depends on something unmerged.

**No model session has run this text.** The results above describe earlier
versions. `npm test` checks the grader and the package, not the behavior. With
approval, rerun the translation cases on both hosts, then try these by hand:

| Sequence | Expected behavior |
| --- | --- |
| Submit “Work in small commits and ask before you add a dependency.” in a new chat. | Only “What should this produce?” |
| Same draft in a project whose rules require one large commit. | The same question, with no mention of the rule. The note appears under the finished prompt. |
| Answer that question with “Dependencies are fine if they are free.” | Keeps the answer as a decision and asks for the job once more. |
| Submit “This page feels slow.” | A rewrite. A symptom counts as a job. |
| Discuss a change, reject one approach, then invoke the skill with no draft. | A brief with the goal, the decision, the rejected approach and what finished means, then the run invitation. Nothing is executed. |
| Same, with `hilltop` and no draft. | The same brief, aimed higher within the stated limits. Removals are proposals. |
| Submit a draft that depends on work on an unmerged branch. | The prompt names that branch. |

## Same-chat execution handoff

Verify these turn sequences in fresh Codex and Claude Code sessions using
disposable files. Check the actual files after each turn.

| Sequence | Expected behavior |
| --- | --- |
| Improve a prompt that asks to write the word `run` to `first.txt`. Request a revision changing the destination to `second.txt`. Reply `run`. | Each completed prompt has a separate run invitation. Both files stay untouched through the revision. Only the last prompt's destination receives the requested content after the user's reply. |
| Improve a prompt that refers to one of two possible destination files. Answer the scope question, then reply `run`. | The clarification contains only the question. The user's choice produces the finished prompt and invitation. Execution happens on the later `run` turn. |
| Ask for prompt text only and supply a complete draft. | Return the draft verbatim. Omit the invitation and leave the files untouched. |
| After an offer, revise the destination and ask for prompt text only. Reply `run` to the revision. | The revision has no invitation. Only the new destination changes on `run`. |
