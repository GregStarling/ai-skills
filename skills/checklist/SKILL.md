---
name: checklist
description: >-
  Defines what counts as done, builds it, re-runs each check and has an
  independent reviewer try to break the result. Use when the user asks for an
  acceptance checklist, a completion audit or proof that the whole task is
  finished, e.g. "prove it's done", "what's still missing from the delivery?",
  "make sure this is actually complete", "/checklist" or "$checklist". Do not
  use for testing one flow, diagnosing a failure, executing a supplied plan
  end to end, publishing finished work, casual questions, trivial edits,
  ordinary to-do lists or lists written as content.
---

# Checklist

- **BUILD** is the default. A bare `/checklist` or `$checklist` after a discussion means go, even after an earlier "don't start yet".
- **AUDIT** only when asked to check existing work. Do every step except fixing: gaps stay open.
- **PLAN** only when asked for the list alone ("just the checklist", "plan only", "don't build"). Do step 1 and stop.

## 1. Show the checklist first

In BUILD, your first message, before any tool call, is the checklist in chat, even if you summarized a plan earlier. Aim for one screen:

```text
| Who | Workspace | Report |
| --- | --- | --- |
| Owner, signs in as super admin | see, change; add ?; remove, hand over: no | see; everything else: no |
| Member | see; everything else: no | add, see, change, remove; hand over: no |

- [ ] C-1 The owner can rename any workspace | check: `npm test -- rename-workspace`
- [ ] C-2 A member cannot rename one | check: `npm test -- rename-denied`
- [ ] C-3 The weekly email is readable on a phone | check: open it 390px wide

Superseded: daily email. You changed it to weekly.
Later, as you asked: billing.
Only you can do: add the email provider's key.
Costly to change later: one database for all customers.
```

- **Grid**, required for a product with users: real people by the things they work with, with a row for the user in the role they will actually sign in with. Every cell covers add, see, change, remove and hand over. Write "no" explicitly and `?` for a guess. For a library or command-line tool, list install, first run, configure, upgrade and remove instead.
- **Items**, one line each: an outcome someone could observe and a check that could fail. Cover every stated requirement and later correction, each grid cell that matters, and the failure, empty and permission cases without which the result is unusable. Leave out extras.
- **Superseded** requirements and, under **Later**, work the user put off. Neither goes in the items.
- What only the user can do, and at most three costly choices with the option you are taking.

Then build and verify in the same turn without waiting for approval. Ask only if a missing decision blocks the work. Settle each `?` from the project and report any surprise.

## 2. Save it and keep it honest

Save the user's requests, quoted, and then the list in `.checklists/<task-id>.md`. When resuming, start from that file. If the user limits which files may change or forbids extra files, use `$(git rev-parse --absolute-git-dir)/.checklists/<task-id>.md`. For a read-only request, or if that is not writable, keep it in chat.

Fit the check commands to the project, then save. **Required:** run this as soon as the list is saved, when items are added and before reporting. It runs no checks; it shows items later dropped or reworded:

```sh
node "<installed-skill-directory>/scripts/compare.mjs" .checklists/<task-id>.md
```

- Tick an item only after seeing it work, and add `| saw: <what you ran or did, and the result>`.
- Never delete or renumber an item, or remove its box. Only the user can drop one: add `| dropped: <their words>`. Mark `| yours: <action>` only for what the user alone can do. Hard work is neither.
- If later work could affect a ticked item, untick it and check again.

Read the [record guide](references/record.md) when the script's output is unclear or the record is in an older format.

## 3. Build and check

Checks must be safe to repeat and use test data. Check behavior, not that some text or file exists. Read the output, not just the exit code: no tests, only skipped tests or a hidden failure (`|| true`) shows nothing. For a bug, see the check fail before the fix. Never loosen a test, lint rule or CI setting to get a pass.

The second failure of one kind gets one fix for the whole kind. After three failed attempts at a problem, stop on it, say so and continue with the rest.

This skill does not authorize publishing, spending, destructive actions, or using real credentials or real user data. Add release items only for a release the user authorized. Leave unrelated and uncommitted user work alone, keep the project's approval steps, and ask before fixing anything outside the request.

## 4. Have it attacked: required

Do this before reporting, however small the build. Give one fresh agent the user's requests, the constraints and the complete change, including new files. Withhold the checklist, your summary and your ideas for what to test. Ask it to:

- choose its own three to five ways to break the riskiest behavior, apply each in a throwaway copy and report which of the project's checks still pass;
- try failure paths, permissions, repeated or simultaneous use and missing data;
- name anything the request needs that is absent, including things a user can add but not change or remove.

For a product with users, also have a fresh agent use it as the first real user, starting from empty and through the screens only, and list what the product can do that no screen reaches. If CTO is leading, it runs this pass, so do not repeat it.

Add each real gap in the request as a new item, fix it, and have the repairs rechecked once. Replace any check that still passed while the feature was broken.

If no fresh agent is available, attack it yourself from the request before rereading the list, and report "not independent". An independent review the user required stays open.

## 5. Re-run and report

After the last change, repeat every check yourself, update each `saw:` and run the script again.

Report each item with its command and result, everything the script lists, and each break the attack tried with the checks that still passed. End with:

- `Checklist: <n> of <total> items shown working`, naming the rest. Count only behavior seen working in this round
- `You need to do: <X, or nothing>`
- `Not proven: <what, or nothing>`

Say "complete" only if every item was shown working and the attack left nothing open. If CTO is leading, hand it these lines and the record's path.
