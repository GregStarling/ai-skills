# Focus

## Complete the Request. Then Stop.

An agent can turn a small task into a refactor, a bug hunt and a list of new
decisions. Focus holds it to what you asked for. It still runs the required
checks, and it adds something you did not ask for only when the result would be
wrong, unsafe or unusable without it.

Other problems it notices are not fixed and not buried in a closing remark. You
get up to three as proposals, each with the file, what was seen, a check and
what done looks like. Where the host has a tool for proposing tasks, such as the
Claude desktop app, each should appear as a card you can start. Elsewhere they
are numbered, and you can reply "do 1". Nothing starts until you say so.

If you ask for a plan, you get a plan. If you ask for analysis, you get all of it.

## Install and use

```sh
npx skills add GregStarling/ai-skills --skill focus --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. Focus is instructions only
and needs no build or runtime helper.

- Codex: `$focus Add a CSV export button to the reports page.`
- Claude Code: `/focus Update the onboarding document for the new setup flow.`
- Plan only: “Use Focus to plan the migration. Do not start implementing it.”
- Natural language: “Stay on task. Complete this edit and stop.”

Focus applies when you ask for it. It works alone or beside other skills, whose
required checks still apply, and it adds no tracking files or permissions.

[Canonical instructions](SKILL.md)
