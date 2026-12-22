# 1000x

Ask what your project could become and get an answer that was tried, not just
imagined.

The agent works out who uses the project and does their main job on the running
product, in a temporary copy. It picks the change that would let the project do
something it can't do today and tests it there. You get one screen: what happens
now, what happened in the test, what to build first and how it could fail. It
recommends only an idea that survived its test, and tries up to three. If none
does, it says there is nothing to build yet.

Say `go` and it builds the smallest version a real user could try, in your
project, then shows you before planning the rest.

## Install

```sh
npx skills add GregStarling/ai-skills --skill 1000x --agent codex claude-code --copy
```

Run from your project or add `--global` for a personal install. You can also copy
this complete folder into your agent's skill directory. No build is needed.

## Use

| You want | Claude Code | Codex |
| --- | --- | --- |
| One bold idea, tested | `/1000x` | `$1000x` |
| The same, on one area | `/1000x focus on onboarding` | `$1000x focus on onboarding` |
| Build the idea you were shown | `go` or `/1000x run` | `go` or `$1000x run` |
| A prompt to paste elsewhere | `/1000x write me a prompt` | `$1000x write me a prompt` |
| Continue an older saved campaign | `/1000x resume` | `$1000x resume` |

Your project isn't edited until you say `go`, `run` or `resume`. Publishing,
deploying, spending and deleting user data still need your approval.

## Changed from earlier versions

`/1000x` used to write a long prompt for a campaign of trials, and `run` started
it. Now `run` builds the idea in front of you. Saved prompts and scoreboards stay
in `~/.local/state/ai-skills/1000x/`. `resume` continues a campaign you had
started, and offers to start a saved prompt you never ran. It needs Node.js; the
rest of the skill is instructions only.

One test on a copy shows that an idea can work. It doesn't show that people will
want it.

[Canonical instructions](SKILL.md)
