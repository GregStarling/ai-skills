# Debug

## Make the Bug Show Its Work.

Debug reproduces a reported failure, fixes its cause and proves the fix. Setup
errors don't count as a reproduction, and a passing retry doesn't close an
intermittent bug. If the failure can't be reproduced, you get what was tried and
the evidence still needed, not a guess dressed up as a fix.

**The second failure of the same kind gets one fix for the whole kind.** Before
every fix, Debug reads the recent commits and the project's notes. If the same
step has failed for a similar reason, it stops patching variants and makes the
change that renders the next one harmless. Before another long run, it replays the
captured input through the failing step alone.

**Each fix is proven by undoing it.** With the fix removed, the original check or a
test must fail; otherwise the fix isn't covered. After three failed attempts at one
problem, Debug stops and says so.

## Install and use

```sh
npx skills add GregStarling/ai-skills --skill debug --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. Debug is instructions only
and uses your project's existing tools and test conventions.

- Codex: `$debug The CLI ignores --retries 0. Reproduce and fix it.`
- Claude Code: `/debug The CLI ignores --retries 0. Reproduce and fix it.`
- Repeat failure: `/debug The planner output was rejected again. Fix it for good.`
- Diagnosis only: “Debug this timeout. Explain the cause without editing files.”

The report opens with `Fixed: yes / no / already fixed / diagnosis only`, the
cause and the evidence, followed by `You need to do:` and `Not proven:`. Earlier versions ended
with a one-line `DEBUG` status; that line is gone.

Debug preserves your uncommitted work and leaves unrelated problems alone. If a
check or replay could touch real or shared data, send a message or charge money,
it works on an isolated copy or asks first. If the
wider fix goes beyond your request, it fixes the bug and offers the rest. A Debug
request alone does not authorize committing or publishing.

## Composition and migration

Debug runs on its own. When CTO leads a build, Debug's evidence goes back to it.
Ship handles a separately authorized release.

Debug is the renamed successor to [Repro](https://github.com/GregStarling/claude-commands/blob/d5babaa934f80fe00a5dad7ccc88f708c67f5ca9/plugins/starling-commands/commands/repro.md).
Use `debug` for installation and invocation; this collection has no `repro`
alias. Start a fresh session after installing. The old plugin and any manually
copied `/repro` command remain separate until you remove them. Preserve manual
customizations in a backup outside discovery folders when switching.

[Canonical instructions](SKILL.md)
