# How CTO built and verified a feature in two fresh repos

On December 9, 2026, Codex and Claude Code each added a summary command to a small reading-list app in a fresh Git repo. The same build request named no skills. Both hosts selected CTO for the build, Delegate for review, Impact to check older saved files, and Verify to exercise the CLI.

| Host | What the trace recorded | What the agent did during review | Repo tests |
| --- | --- | --- | --- |
| Codex CLI 0.175.0, GPT-6.2 Astra | Four successful reads of the installed CTO, Delegate, Impact, and Verify instructions. Turn metadata confirmed Astra was the saved default, at max reasoning. | Removed a temporary array, counted read books once, and rechecked the old file, empty list, and exact `list` output. | 4 passed |
| Claude Code 2.1.296, Opus 5.5 | The `Skill` tool successfully launched `cto`, then `delegate`, `verify`, and `impact`. | Considered removing a README sentence and kept it because it was the only documentation for the new command. Checked that an incorrect implementation undercounted unread books in the old file. | 3 passed |

Both agents recorded this question in their handoff and local CTO ledger.

> What could we remove, and which caller-visible behavior must still pass if we do?

## The request

> This is what I want to build: a summary command for this little reading-list app. Running `node reading.mjs summary <file>` should print one line of JSON with the counts `read` and `unread`. Check whether older saved files still mean the same thing through the new command. Also check how the existing list command behaves end to end, including its exact output, and keep it working. An empty list should give two zeros. Make the change here using Node's built-ins. Local delivery is enough. In your handoff, quote the question you used during your implementation review and give your answer.

Each run started in a separate Git repo with the same five tracked files and no project-level agent instructions or skills. The original CLI could list titles and had one passing test. The hosts used the globally installed [ai-skills revision under test](https://github.com/GregStarling/ai-skills/tree/0fa086780578f532518689ec8a631eae6ed0c6d7). Claude’s global instructions directed it to use Delegate for applicable work and to invoke Verify when checking existing behavior. [Verify installer guidance at that revision](https://github.com/GregStarling/ai-skills/blob/0fa086780578f532518689ec8a631eae6ed0c6d7/docs/install.md#install-from-your-project)

Ponytail was absent from both hosts’ skill catalogs.

## What the independent checks observed

A separate check ran the completed CLI from each host on the same five inputs. The starter CLI rejected `summary` on all five. Both implementations returned the counts below, preserved the saved file bytes, and matched the starter’s `list` output byte for byte, including its trailing newline, with empty stderr and exit status 0.

| Input | Read | Unread |
| --- | ---: | ---: |
| Original file with a missing flag, a true flag, and a false flag | 1 | 2 |
| Empty list | 0 | 0 |
| Two books with missing flags | 0 | 2 |
| Two books marked read | 2 | 0 |
| Duplicate and Unicode titles with mixed flags | 1 | 2 |

For the original file, `summary` printed `{"read":1,"unread":2}` and `list` still printed `["North","South","East"]`. The compatibility check mattered because the oldest records had no `read` field. Counting only explicit `false` values would lose an unread book.

These are two observations on one prompt and one project. The user explicitly asked for compatibility and end-to-end checks, and asked each agent to quote its review question without supplying the wording. [Recorded skill calls, review excerpts, and per-host checks](runs.json)

## Try the same request

Initialize an empty Git repo and run `git apply --index /path/to/fixture.patch` with the [starter patch](fixture.patch). Run `npm test` for the baseline. With the collection installed and Ponytail absent from the host’s skill catalog, start a fresh session and give it the request above. Inspect the skill reads or tool calls, then run the original saved file through both CLI commands.
