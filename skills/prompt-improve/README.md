# Prompt Improve

Turn a rough prompt into one you can send, or turn the discussion you just had
into a brief for a fresh session.

Your wording, limits and scope stay. Where your plain words describe something
with an established name, the rewrite uses that name. A draft that already
works comes back unchanged.

## Install

```sh
npx skills add GregStarling/ai-skills --skill prompt-improve --agent codex claude-code --copy
```

Run from your project or add `--global` for a personal install. You can also copy
this complete folder into your agent's skill directory. No build is needed.

## Use

| You want | Claude Code | Codex |
| --- | --- | --- |
| A better version of a draft | `/prompt-improve <draft>` | `$prompt-improve <draft>` |
| A brief from this discussion | `/prompt-improve` | `$prompt-improve` |
| The most ambitious version | `/prompt-improve hilltop <draft>` | `$prompt-improve hilltop <draft>` |

If your draft says how to work but not what you want, you get one question:
“What should this produce?” If it conflicts with a project rule, you get a note
under the prompt.

`hilltop` questions assumptions and looks for the practical limit. It never
widens your scope, spending or risk, and anything it would remove comes back
as a proposal.

Nothing runs while the prompt is being written. Copy it, ask for an edit, or
reply `run` to start the newest version in the same chat.

For formal requirements, use
[Spec](https://github.com/GregStarling/ai-skills/tree/main/skills/spec).

[Canonical instructions](SKILL.md)
