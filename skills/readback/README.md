# Readback

Check what your agent thinks you asked for before work begins. Readback separates
the result you want from the way you suggested getting there. You can correct
a detail without restating the whole request.

## Install

```sh
npx skills add GregStarling/ai-skills --skill readback --agent codex claude-code --copy
```

Run from your project or add `--global` for a personal install. You can also copy
this complete folder into your agent's skill directory. No build is needed.

## Use

- Codex — `$readback Let editors preview a newsletter without sending it.`
- Claude Code — `/readback` after discussing a change
- Natural language — “Before we start, explain what you understand.”

Readback might say that editors should see the final layout while the mailing
list stays untouched. If you need a test message delivered to the editor too,
say so. The agent updates the affected scope and checks.

A standalone readback stops there. Say “proceed” to start the authorized work.
During a substantial build, CTO can use the same check and keep going when
there's no material decision left to make.

[Canonical instructions](SKILL.md)
