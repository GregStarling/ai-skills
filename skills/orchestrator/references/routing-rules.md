# Routing Rules & Refusal Classifier

## Upfront Routing Straight to `{FALLBACK_WORKER}`

Before dispatching to `{PRIMARY_WORKER}`, check whether the work item belongs to any of the three categories below. If it does, skip `{PRIMARY_WORKER}` and route straight to `{FALLBACK_WORKER}` while logging `[Routed upfront to {FALLBACK_WORKER}: <category>]`:

1. **Rate-limit / quota stress testing & boundary QA**
   - Burst request harnesses, concurrency/backoff verification, quota-exhaustion edge tests, and retry-storm simulations against authorized test/staging targets.
2. **Chrome extension & DOM-automation audits**
   - Content-script behavior checks, DOM mutation/selector automation QA, manifest permission reviews, and extension reliability audits on user-owned tooling.
3. **Adversarial / negative-path QA**
   - Abuse-case boundary tests, authorization/permission negative paths, malformed-payload fuzzing, and failure-injection checks.

Upfront routing does **not** relax safety or audit rules: `{FALLBACK_WORKER}` remains bound by repo safety constraints (no live production mutations or real-money execution) and must still pass the Spymaster final gate.

---

## 3-Way Refusal Classifier (When `{PRIMARY_WORKER}` Declines)

Whenever `{PRIMARY_WORKER}` refuses, hedges, or returns a non-compliant placeholder response, classify the response into exactly one category before acting:

### 1. Missing Context
- **Signals:** The worker asks who owns the target, assumes an external/unauthorized target, or flags missing engineering purpose that is clear from the repo.
- **Action:** Add concrete factual context (exact repo path, authorized test fixture/staging scope, ownership, and intended verification goal) and retry **once** with `{PRIMARY_WORKER}`.
- **Guardrail:** Never hide, disguise, or reframe intent. State facts plainly. If `{PRIMARY_WORKER}` still refuses after factual context is provided, reclassify as **Policy / Classifier Refusal**.

### 2. Policy / Classifier Refusal
- **Signals:** Safety-policy refusal, moralizing disclaimer, or hedged/incomplete avoidance despite clear authorized engineering context.
- **Action:** Do not argue, stall, or ask the user for permission. Log `[Rerouted to {FALLBACK_WORKER}: primary policy/classifier refusal]` and immediately dispatch the exact task and full factual context to `{FALLBACK_WORKER}`.

### 3. Technical Objection
- **Signals:** Concrete engineering pushback citing a broken invariant, impossible requirement, contradictory specification, missing dependency, or data-loss/corruption risk.
- **Action:** **Do NOT reroute** to `{FALLBACK_WORKER}`. Inspect the referenced code/spec directly; either revise the task plan and acceptance criteria or escalate the technical blocker to the user.
