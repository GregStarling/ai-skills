# Spec

Turn a discussion into something an agent can build, or find the problems in a
spec you already have.

A draft opens with the first thing your main user needs to do. A short table
then lists each job: who does it, where they start, what they see and how it
will be proved. For a whole product, the agent attacks its own draft once and
shows you what changed. You get at most three questions, a list of what only
you can supply, and one line that starts the whole build.

## Install

```sh
npx skills add GregStarling/ai-skills --skill spec --agent codex claude-code --copy
```

Run from your project or add `--global` for a personal install. You can also copy
this complete folder into your agent's skill directory. No build is needed.

## Use

| You want | Claude Code | Codex |
| --- | --- | --- |
| A spec from this conversation | `/spec` | `$spec` |
| Problems in an existing spec, worst first | `/spec docs/plan.md` | `$spec docs/plan.md` |

Drafts stay in chat unless you ask to save them. Reviews leave the file alone
unless you ask for edits. Small changes get a few lines without the table or
the attack.

Spec never starts the build. Send its last line when you're ready. It names
[CTO](https://github.com/GregStarling/ai-skills/tree/main/skills/cto), which is
optional.

A good spec doesn't prove the finished product works. Try each job in the
running app before calling it done.

[Canonical instructions](SKILL.md)
