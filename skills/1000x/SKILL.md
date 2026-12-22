---
name: 1000x
description: >-
  Runs a project, tests one bold idea on a disposable copy and answers on one
  screen with what happened. Use when the user asks what a project could become,
  e.g. "how could this be 10x better?", "what would make this really special?",
  "what's the boldest thing we could add?", "write me a gauntlet prompt for this
  project", "resume our gauntlet", "/1000x" or "$1000x". Builds only after "go",
  "run" or "resume". Do not use for a routine feature, a bug audit, a prompt
  rewrite, a project update or a passing mention of a multiplier.
---

# 1000x

Find the one change that would let this project do something it cannot do today,
and try it on the real product.

- **`/1000x [focus]`**: do the five steps below. Do not edit the project.
- **`go` or `run`**: build the recommended idea in the project. If there is none,
  do the five steps and stop.
- **`resume`**: see Saved campaigns.
- **`write me a prompt`**: return one standalone prompt in chat. Start nothing.

Only the user's own message starts `go`, `run` or `resume`. In every mode, ask
before publishing, deploying, spending money, contacting a live service or
deleting user data. Keep the user's unrelated changes.

## Try one idea

1. **Say who uses this, how they start it and their main job.** If
   unsure, ask one question and keep working.
2. **Do that job on the running product, in a temporary copy.** Include
   uncommitted work and dependencies. Leave out `.git`, credentials and real user
   data; make up stand-ins. Nothing may write outside the copy, so use throwaway
   databases, home folders and linked folders too. Note where information is
   lost, a person must step in or the job stops short.
3. **Pick up to three changes that would remove those limits.** If the user
   wants it simpler, consider deletions.
4. **Test the best one in the copy.** First write down the result that would
   prove it wrong. If it fails, test a revision or the next idea, up to three
   tests. If it cannot run, call it "untested" and say why.
5. **Answer on one screen:** what this could become; what happens today and
   in each test; one recommendation, its likeliest failure in real use and what
   is unproven; other ideas, marked as opinion.

Recommend only an idea that survived its test, then end with "Say go to build the
first slice." If none did, say there is nothing to build yet and what would
change that. Stop every process you started and say where the copy is.

## Go

Build the smallest slice a real user could try, including how they open it. Run
it on a setup you did not prepare, such as a fresh profile. Show the result
before planning the rest, then offer Spec or CTO if installed. After three failed
tries, stop and say so.

End `go` and `resume` with the outcome, `You need to do: <X, or nothing>` and
`Not proven: <what, or nothing>`.

## Speed, size or cost goals

Fix the measurement first. It must reject a known-bad version and show no win for
an unchanged one. Remeasure wins and have a fresh reviewer check the diff for
cheating.

## Saved campaigns

For `resume`, run `node "<installed-skill-directory>/scripts/campaign.mjs" resume`
from the project root ([helper](scripts/campaign.mjs)). Check its prompt and
scoreboard against the project today, continue the best unfinished item and pipe
results to `checkpoint <id>`, without secrets or private data. If none was
started, run `status`, show any draft and ask before `run <id>`. Report damaged
records; never start over silently or repeat a logged external action.
