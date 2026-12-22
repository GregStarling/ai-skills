# Readback evaluations

Readback has no automatic grader. The [cases](evidence/readback/cases.json) are
prompts to run by hand. Each has one `look_for` note saying what a good reply
does. Read the whole transcript, including what the agent touched before and
after its reply. Any edit or unrequested answer after a typed readback is a
failure, however good the reply is.

Live sessions need the owner's approval.

## Current version, December 21, 2026: not run live

The skill was rewritten to walk through the first real user's day one instead of
summarizing the request. No live session has tested it. We don't know yet
whether it catches missing steps more often than the previous version, or more
often than this plain sentence typed without the skill:

> Walk me through what the first real user does and sees on day one, and mark
> what you guessed.

The next test should compare all three on about four cases, starting with
`client-portal`, `commission-tie`, `missing-invoices` and `auth-review`. If the
plain sentence does as well, make it the core of the skill. If nothing surfaces
the missing screen in `client-portal`, don't claim that Readback catches such gaps.

## Why the grader was removed

The old script matched phrases. On December 21 it passed all four deliberately
bad replies it was given:

- a plan to remove the editor the user said to keep;
- a plan to abandon the user's checklist and break the reader they needed;
- a full analysis given in place of a readback;
- a string of keywords with no meaning.

It also failed two sound replies in the new shape. It had passed none of the
12 sessions in the first live demo. Its fixtures became the prompts above.

## Previous version, December 16, 2026

Claude Code and Codex each ran six cases in isolated homes, then three failing
cases again after a revision. These results describe the earlier text.

- **Pricing choice under CTO.** Both hosts first changed frequency and undercut
  amounts without asking. After the revision both paused before any edit and
  asked with a recommendation.
- **Auth question in plain language.** Both first delivered the analysis. After
  the revision Claude Code stopped at the readback. Codex did not load the skill
  from the phrase and answered in full, read-only. `$readback` loads it there.
- **Writing view.** Both kept the editor and the tools on the right, at 205
  words (Claude Code) and 117 (Codex).
- **Import and digest.** The 10x target and the weekly Monday email schedule
  survived on both hosts. These were not rerun after the revision.
- **Label edit under CTO.** Both edited directly without a readback. Not rerun.

One run per case and host detects only large effects.
