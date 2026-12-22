# Design Director

## See It Before You Choose It.

Ask for a new look and you get your current screen beside two or three rendered
options, one recommendation and one question. The agent waits for your answer,
builds one real screen, and lets you try it before the look spreads.

Small refinements skip all that: the agent makes the change and shows you before
and after.

## Install

```sh
npx skills add GregStarling/ai-skills --skill design-director --agent codex claude-code --copy
```

Run from your project; add `--global` for personal installation. Or copy this
complete folder into your agent's skill directory. The skill is instructions; it
renders with whatever browser tool your agent already has. Node.js 18+ is needed
only for the optional design record.

## Use

- Claude Code: `/design-director make the billing page feel modern`
- Codex: `$design-director tighten the spacing on the settings page`

| You ask for | You get |
| --- | --- |
| A new screen, layout change or restyle | Today plus 2-3 options, then a wait for your pick |
| A small improvement | The change, with before and after |
| A look you already drew, described or approved | One real screen built to match |
| A design question or review | A plain answer from the real screen; nothing is changed |

Reply with a letter, or something like "B, but tighter". Say "you decide" and the
agent chooses, and labels the choice as its own. If nobody can answer, it returns
the options and waits. A pick approves the look, not publishing or deploying.

Every option must stay accessible, honest and recoverable. Once you keep a look,
the agent saves up to ten plain rules in your project's design doc or agent
instructions, if edits are allowed, including what you rejected and why.

## Limits

If the agent has no way to render, it says so and gives you files to open. Pictures
do not prove a design works for your users; that is why you try one real screen
first. No claim is made that this improves design quality by any measured amount.

## Works with other skills

CTO can use it before building a new or replaced screen, and Ship can release the
result when you ask. Neither is required.

## Optional design record

Ask for `design_resolution.v1` if a host or tool needs a structured record of the
decision. The validator checks its format and encoded evidence rules, for example
after a Codex project install:

```sh
node .agents/skills/design-director/scripts/validate-proposal.mjs design-resolution.json
```

For a Claude-only project install, use `.claude/skills/design-director/` instead.
A pass does not show that the evidence is true or that anyone rendered, saw or
approved the design. Without a host that stores records, it is advisory.

## Source and migration

Imported from [GregStarling/design-director](https://github.com/GregStarling/design-director/tree/fdde87494b4f6ccefc6cce9ebff6c7c396cb459d)
and since rewritten around the user's pick. The [MIT license](LICENSE) travels with
this folder, and the [source ledger](references/source-ledger.md) keeps its lineage.

Earlier versions returned a JSON record every time and chose without asking. If you
relied on that record, ask for `design_resolution.v1` by name. Back up an older copy
outside your agent's skill folders before replacing it, then start a fresh session.

[Canonical instructions](SKILL.md) · [Record contract](references/contract.md)
