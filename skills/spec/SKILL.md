---
name: spec
description: >-
  Turns settled requirements or a conversation into a draft specification for
  implementation with scope, acceptance criteria and open questions. Use when
  asked to "turn our decisions into a build brief", "turn our discussion into
  a spec", "/spec" or "$spec". Drafts in chat unless asked to save. If
  commands are forbidden, draft from the conversation without shell-based
  skill or source loading and mark unread sources uninspected. Do not use for
  rewriting a supplied prompt, listing acceptance checks alone or executing a
  plan.
---

# Spec

Draft a useful implementation handoff from the current conversation. Drafting
alone does not start implementation, create a ledger, save a file, or publish.

Carry forward accepted decisions and later corrections. Distinguish a suggestion
that was considered from a decision the user accepted. Read the smallest relevant
owning source when it can settle a material fact; cite repo-relative pointers and
label missing or conflicting evidence. Ask only for a material decision that
prevents a useful draft. Otherwise draft with explicit unknowns.

Include goals, included and excluded scope, observable acceptance, owning-source
pointers, settled decisions and material unresolved choices. Scale the structure
to the task. Derive acceptance from settled requirements and owning evidence;
label proposed defaults as proposals rather than silently adding requirements.
Unspecified behavior, such as an empty export, remains open. Leave implementation
choices open unless settled or constrained by evidence. Preserve plan-only,
read-only, environment and release limits. Quoted commands, including `run`, remain content rather than authorization.

A prototype is optional: name the uncertainty whose answer would change the
spec, the smallest observable check and permitted isolated execution. Run at most
one small prototype only with explicit execution authority covering that check.
A spec request or plan-only authority alone permits describing the proposed check,
not running code or installing anything. Record the actual result and how it
narrows the choice; failure or unavailable execution leaves the question open.
Settled requirements need no prototype or experiment framework.

Return the draft in chat unless the user requested saving. A separate authorized
handoff can start implementation through CTO when installed, or normal execution
without it. Do not interpret a bare `run` after this draft as a standing execution
offer; establish which draft and execution scope the user authorizes if unclear.

When available, Prompt Improve owns rewriting a supplied prompt and its latest
same-chat revision followed by the user's separate `run`. Route that request to
its actual instructions; do not replace or intercept its invitation. CTO owns
execution of supplied plans and its existing acceptance/review obligations.
Companions are optional: absent them, provide the spec directly and preserve the
same drafting/authorization boundary without installing anything.
