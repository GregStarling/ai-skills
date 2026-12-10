# Delegate intake trial

On December 9, 2026, both workflows produced the correct result on every run. Codex also used fewer model-requested tools in every pair. Claude used one extra tool on both research runs, which missed the adoption rule recorded before the sessions began.

| Host | Correct outputs, current → lighter | Model tool calls | Total elapsed | Decision for the tested path |
| --- | --- | --- | --- | --- |
| Codex CLI | 4/4 → 4/4 | 28 → 20 | 139.6 s → 130.3 s | Use the shortcut when the host supplies a trustworthy sample |
| Claude Code CLI | 4/4 → 4/4 | 34 → 21 | 74.6 s → 54.9 s | Keep the existing intake |

### What was tested

Two fresh native sessions per arm and task used identical source bytes, prompts, tool permissions, model selection and effort within each host. Order alternated. Each edit had to reproduce three documentation files byte for byte from the published ai-skills npm installation fix. A read-only support question had to recover seven release fields, including both fallback strings, from a pinned HollerAgain source snapshot and cite both source files. The independent grader also checked every file in the disposable workspace. No output required a second attempt. The exact tasks, rule and file hashes are in [the protocol](protocol.json) and [frozen manifest](frozen.json).

| Task | Codex calls by pair | Claude calls by pair |
| --- | --- | --- |
| HollerAgain support question | 8 → 6 and 8 → 6 | 3 → 4 and 3 → 4 |
| ai-skills installation docs | 7 → 4 and 5 → 4 | 16 → 10 and 12 → 3 |

The runner supplied the same stable assignment ID to each arm. Both real IDs were outside the existing 10% sample. In the lighter arm the runner called the sampler once before each session and supplied its result in trusted instructions. The four automatic calls per host are included in elapsed time and excluded from model tool calls. The current workflow invoked intake in all eight control sessions. One Claude research control supplied an invalid work type, so it received an unavailable result and still answered the task correctly. All four Codex controls returned a successful intake receipt. Neither lighter arm invoked intake manually.

Codex requested four failed tools in the current arm and two in the lighter arm. Claude requested two and one respectively. The totals above include these attempts. One Codex research pair took longer with the shortcut, 30.9 s → 40.8 s. Each host ran at medium effort with the existing subscription. Claude identified its served model as `claude-sonnet-5-5` in the stream. The Codex record identifies `gpt-6.1-sol` in the launch arguments only. Marginal cost was outside the experiment. Per-run token usage, individual tool counts and native trace hashes are in [the results](results.json).

### Adoption boundary

The Codex result covers ordinary source research and fully specified low-risk mechanical edits with a runner-provided, assignment-specific sample. The sessions used native CLIs with controlled instructions. Desktop hook installation, automatic skill discovery and starting a second assignment in an existing chat were outside this trial. An installation needs to verify that its host supplies the sample for the current assignment. Sessions without a trustworthy sample use the existing intake.

The existing routing function was also exercised for a sampled research task (economy review), a sampled mechanical edit (frontier review), explicit independent review in both roles, an inherited hard bug, unknown handoff risk, and medium-risk implementation. These are local routing controls. Live reviewed-task quality was outside the two ordinary, unsampled cases. The reviewer role and the executor remain separate. See [the controls](controls.mjs).

### Installed Codex verification

After the owner trusted the personal prompt hook, a fresh Codex CLI session used the installed skill and the normal host hook on the HollerAgain support question. The returned sample matched the native session, turn and existing audit policy. The model checked the release helper and plist, returned the correct identifier with both source line ranges, and completed the unsampled assignment without manual intake. The workspace hashes matched before and after. This additional session is separate from the 16-run comparison. [Installed result](installed-codex.json)

### Reproduce

Use the recorded CLI versions and authenticated subscriptions with ai-skills at `~/ai-skills` and HollerAgain at `~/HollerAgain/holleragain`. From the ai-skills repository, reconstruct the exact trial in a new temporary directory. Running `run.py` starts 16 fresh model sessions.

```sh
trial_dir=$(mktemp -d)
evidence=docs/evidence/delegate-light-intake
for file in run.py summarize.py controls.mjs protocol.json frozen.json candidate.patch; do
  cp "$evidence/$file" "$trial_dir/"
done
mkdir -p "$trial_dir/baseline" "$trial_dir/candidate"
git archive c31fc460a8202739adc3105eac6532b5ff642e5e:skills/delegate | tar -x -C "$trial_dir/baseline"
cp -R "$trial_dir/baseline" "$trial_dir/candidate/delegate"
(cd "$trial_dir/candidate/delegate" && git apply --no-index "$trial_dir/candidate.patch")
(cd "$trial_dir" && node controls.mjs && python3 -u run.py && python3 summarize.py > results.json)
```

The runner verifies the frozen instructions, protocol and grader before making model calls. It reads the pinned source objects and grades finished work outside each task directory. Each fresh run produces a local `runs/` directory with launch arguments and native traces for independent inspection. The checked-in results include trace hashes and omit raw provider conversations.
