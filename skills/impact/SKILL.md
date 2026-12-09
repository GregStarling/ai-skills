---
name: impact
description: >-
  Checks whether a change preserves compatibility for existing callers, saved
  data, or public contracts. Use when someone asks what a change could break
  or whether an older client or file still works with the new version, including
  a compatibility check during a CTO build. Also use for /impact or $impact.
  Keep the check scoped to the named change.
---

# Impact

Use the existing review workflow when installed, applying this narrow lens to
the named change. Discover its actual instructions; do not add a mandatory review
stage, fan out agents, or repeat a still-valid independent review. Without a
companion, perform the focused review directly. Never install another skill to
make this entrypoint work.

Start from the change and the question it could affect. Follow relevant direct
callers, shared readers/types, stored data, configuration, public contracts and
user flows until the material compatibility question is clear. Widen only when
a sourced dependency makes the answer uncertain; do not inventory the repository.
Distinguish observed facts from assumptions and cite file/line or revision evidence.

Name the decisive uncertain assumption and the smallest executable probe that
could disprove it. For a reader change, use the same old stored bytes through the
actual new read path, asserting the returned meaning rather than only successful
process startup or parsing. An isolated incompatible variant should fail and a
compatible variant should pass against those same bytes when exercising a
compatibility proposal. Record fixture/reader identity, command, observed outputs
and limits; do not alter old bytes to make the new reader pass.

Honor the user's execution and edit authority. A read-only request may use an
existing nonmutating check when authorized, but does not permit creating fixtures
or changing readers. If execution or an authentic old fixture is unavailable,
state the missing proof and exact next check. Use a disposable fixture only when
permitted and label it as mechanism evidence, not production compatibility.

Return the relevant call/contract paths, proven effects, decisive assumption,
probe result or proposed command, unverified consumers/environment behavior and
any material finding. Feed this evidence into the existing review record when
one exists; do not create another tracker. A narrow passing probe never proves
all affected flows safe or substitutes for required fresh independent review.
Delegate retains routing and required review, Debug owns demonstrated bug repair,
and Verify can supply valid flow evidence when installed. All are optional;
missing required independent review remains an explicit limit.
