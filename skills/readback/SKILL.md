---
name: readback
description: >-
  Shows what the first real user will do and see on day one, one sample
  result and what the agent guessed, before work begins. Use when the user
  asks to check understanding, e.g. "read that back to me", "tell me what you
  think I'm asking for", "make sure we're on the same page", "before we
  start, explain what you understand", "/readback" or "$readback". Do not use
  for rewriting a prompt, writing a specification, tracking or proving
  completion, testing a flow or giving a project briefing.
---

# Readback

Show the user what they are about to get while it is cheap to change. Do not
summarize the request back to them.

Use the request given with the command, otherwise the latest one, with later
corrections applied and rejected ideas left out. If there is none, ask for it.
Check the project and its spec, read-only, just enough to make the walk true.

Reply in this order, under 200 words plus any sketch:

1. **Wrong premise**, if the request relies on something untrue or its wording
   would miss the goal.
2. **Day one.** Name the first real user. In 3 to 5 lines of "does X, sees Y",
   cover getting in, starting from empty, the main job, and changing or undoing
   it. Say where a step has no screen or permission. If nothing has a screen,
   follow whoever runs it or reads the report.
3. **One result.** A sketch, sample output or worked example, labeled as an
   example. With rules or numbers, include the zero or tie case.
4. **My guesses** that would change the result. Keep stated limits exact.
5. **One question at most.** Ask when a choice is theirs, such as a price,
   threshold or option left open. Number 2 or 3 visibly different results and
   recommend one. List others like it as unanswered, not as guesses.

A small, clear request gets one sentence instead.

A readback the user asked for is your whole reply. Stop there, even if they
also asked for an answer or the work. Change nothing and start no agents. A
later "go" starts that work and adds no permission.

After a correction, show only the changed lines. Carry it into the work, its
checks and any brief to another agent.
