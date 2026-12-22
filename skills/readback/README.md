# Readback

See what you're about to get before the work starts. Readback walks through what
the first real user does and sees on day one, shows one sample result and lists
what your agent guessed. You fix the wrong line instead of finding it after the
build.

## Install

```sh
npx skills add GregStarling/ai-skills --skill readback --agent codex claude-code --copy
```

Run from your project or add `--global` for a personal install. You can also copy
this complete folder into your agent's skill directory. No build is needed.

## Use

- Codex — `$readback Let members book a room.`
- Claude Code — `/readback` after discussing a change
- Natural language — “Before we start, explain what you understand.” Codex may
  not load the skill from a phrase, so type `$readback` there.

An illustrative reply:

> **Day one.** Dana, a new member, signs in and sees “No bookings yet”. She picks
> a room and a time and sees it on her list. To cancel, there is no screen. Only
> an administrator can do it.
>
> **Example.** Two people pick Room A at 2:00. The first gets it. The second
> sees “Just taken” and the next free time.
>
> **My guess.** Members can't book for someone else.
>
> **Should members cancel their own bookings?**
> 1. Yes, with a Cancel button on each booking (recommended)
> 2. No, they see “Ask an administrator”

Correct any line, or say “go” to start. Until then nothing is changed. A small,
clear request gets one sentence. Readback can't show a problem your agent
didn't think of.

[Canonical instructions](SKILL.md)
