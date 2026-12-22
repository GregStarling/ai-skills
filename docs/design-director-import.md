# Design Director import

Source: [GregStarling/design-director at fdde874](https://github.com/GregStarling/design-director/tree/fdde87494b4f6ccefc6cce9ebff6c7c396cb459d).

This page records the original import. The skill has changed since; see
[Changes since the import](#changes-since-the-import).

The collection imported the complete `skills/design-director` folder and includes
its upstream MIT license in the consumer bundle. At import the six reference
documents, validator, and host metadata were byte-for-byte identical to upstream.
SKILL.md only clarified validator invocation: resolve the installed skill path
and the project's proposal path, rather than assuming the current directory is
the skill folder. The added README uses the collection's standard installer and
keeps the distinction between structural validation and actual design evidence.

No custom installer is imported. No new package dependency, constitution storage,
provider service, personal installation change, upstream retirement, or design
policy revision is part of this migration. Existing skills are unchanged.

## Validation at import

- Upstream equality checks passed for all six reference guides, the validator,
  host metadata, and MIT license. The only imported instruction change is the
  validator-path clarification described above.
- Nine retained validator contract tests cover all four resolution types and
  rejection of floor changes, heuristic promotion to established authority,
  mismatched rollback revisions, unrelated amendment evidence, and unknown surfaces.
- Full repository suite: 922 passed, 3 existing skips, 50 test files. Typecheck,
  build, portable packaging, skill-format, link, and whitespace checks passed.
- Disposable Skills CLI installations of Design Director alone and all six
  consumer skills succeeded for Codex and Claude Code. Every installed file
  matched its source. Both hosts' installed validators accepted a valid fixture
  and rejected an invalid one from the consumer project directory.
- Existing consumer skill folders remain unchanged; no personal installation or
  saved setting was changed.

Synthetic validator contract fixtures establish structural behavior only, not
real product design quality. This migration does not claim a new rendered design
evaluation, live host-runtime adoption, or production deployment.

## Changes since the import

On 2026-12-21 the skill was rewritten around the user's own pick:

- A new or replaced look now means today's screen plus two or three rendered
  options, one recommendation, and a wait for the user's reply. "You decide" is
  allowed and labelled as the agent's choice. One real screen is built and tried
  before the look spreads.
- Refinements are made directly, with before and after pictures. The description
  accepts styling requests, and a look the user supplied or already approved, which
  goes straight to one real screen.
- The JSON design record, validator and references are optional and read only when
  `design_resolution.v1` is asked for. References that told the agent to choose
  without the user were changed to match, so they are no longer identical to upstream.
- The validator now rejects floor clause ids disguised by capitals or spaces,
  refuses extra arguments instead of ignoring them, and says that a pass covers
  format only. The record's fields are unchanged.

Validator tests cover malformed, missing and disguised input, and a valid record for
a look nobody rendered. Text tests guard the wait for the user, not whether an agent
obeys it. No live agent run, real product redesign or design-quality gain is claimed.
