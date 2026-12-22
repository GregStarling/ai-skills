# Skill Audit

## Do Your Skills Load, and Did They Work?

A skill can be well written and still never reach the agent. An app update can
add a built-in command with the same name and quietly drop yours. Claude Code
did this to custom `/ship` skills.

Type `/skill-audit` and you get one screen: which of your skills an app did
not load, what went wrong in your recent runs, and the one fix worth making. It
reads session records already on your computer and changes nothing.

## Install

```sh
npx skills add GregStarling/ai-skills --skill skill-audit --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. The scripts need Node.js and
nothing else.

## Use

| You type (use `$skill-audit` in Codex) | You get |
| --- | --- |
| `/skill-audit` | Whether your skills load, and problems seen in recent runs |
| `/skill-audit .claude/skills/my-skill` | A review of that skill's writing, against everything installed |
| `/skill-audit collection` | The same review for every installed skill |
| `/skill-audit retro <run>` | A diagnosis of one named run |
| `/skill-audit outcomes <plan>` | A comparison of task results with and without a change |

It runs only when you type it. It does not create skills.

## What the load check can tell you

- **Replaced by a built-in:** the app has its own command of that name. For
  `ship`, rename yours or add `"skillOverrides": {"ship-local": "off"}` to
  Claude Code's `settings.json` (version 2.1.333 or later), then restart.
- **Missing, hidden by a setting, or a different skill listed under that name.**
- **Cannot tell:** there is no usable record. This is never reported as healthy.
  It is the normal answer right after an install, until you start a new session,
  and for skills that run only when typed.

Limits: it reads Claude Code's session files, whose format is undocumented and
may change. It does not read Codex records, so on Codex it says it cannot tell.
It checks your personal skills and the current project's. Synced and plugin
skills are not checked.
"Loaded" means the app offered the skill to the agent, not that the skill did
its job. The script prints names, versions, dates, counts and file locations,
never message text. The agent then opens up to 20 of those runs to see what went
wrong, so that text enters your current conversation.

## Reviewing how skills are written

The folder and `collection` reviews check names, descriptions and references
against Anthropic's authoring guidance, and look for skills that compete for the
same request or share a name. They fix reference housekeeping after a backup,
write numbered proposals to AUDIT.md for everything else, and stop for your
approval. Generated, synced and installed copies are reported, not edited.

After approval they can measure which skill fires before and after. Those trigger
tests need the `claude` CLI and count against your Claude Code usage limits, so
the session count is shown first. On Codex they are reported as not run.

An outcome comparison starts with a dry run and needs your explicit go-ahead for
live sessions. [Outcome comparison instructions](references/outcomes.md)
