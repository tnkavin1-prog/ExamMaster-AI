# Recall 2.0 — Approved Design Capture

Status: **Approved & Implemented** (2026-08-14)
Plan: `docs/superpowers/plans/2026-08-14-recall-2-0.md`
Scope: atomic questions, verified answers, validated MCQs, scope-aware cycle coverage, SRS, intelligent selector, verification gate + review workflow.

---

## 1. Problem

Imported quiz sources were concatenated into multi-question blobs, answers were
unverified text strings, MCQs were unvalidated (duplicates, >1 correct, no
correct option), and recall sessions had no notion of *coverage* — a user could
be served the same small subset forever while the rest of the bank stayed
unseen.

## 2. Design decisions (approved)

### 2.1 Atomic questions (D1)
Every persisted `RecallQuestion` is **atomic** (single question). The importer
runs `segmentQuestion` over each parsed item and flattens fragments
(preserving `positionInSource` + `fragmentIndex`). Fragments with
`confidence === "LOW"` are still created but marked
`verificationStatus = "NEEDS_REVIEW"` with a note — never silently fabricated.
A `looksMultiQuestion(text)` guard is also enforced client-side in the quiz
player: a concatenated block is never quizzed.

### 2.2 Verification chain (D2)
Answer resolution priority: **SOURCE → BANK → EXPLANATION → AI → NEEDS_VERIFICATION**.
- SOURCE: answer text from the source itself (no AI).
- BANK: near-duplicate verified twin reuses its answer (no AI call).
- EXPLANATION: `deriveAnswerFromExplanation` when exactly one option matches.
- AI: Gemini batch (batch 40, per-batch transaction) — answer + rationale +
  confidence; persisted as VERIFIED only when `confidence ≥ 0.85`.
- Otherwise `NEEDS_VERIFICATION`; provider failure / invalid JSON → skip, no
  partial write, no throw.

Option generation: when `options.length < 4`, one combined generation call
creates 4 options + answer letter; output zod-validated (exactly 4 options,
1 answer letter, confidence, rationale); `optionMeta.source = "GENERATED"`,
`optionMeta.validated = true`. Re-running the pass skips already-validated
questions (no AI calls — idempotent).

### 2.3 Conflict handling (D3 — Correction #2)
A globally VERIFIED question is never overwritten. When a new source answers
differently: link gets `conflictStatus = "CONFLICT"`, the question stays
unchanged, the source's `conflictCount` increments, and the question moves to
`NEEDS_REVIEW` with provenance (conflicting source names). Resolution is
authorized: `resolveSourceConflict` (accept new source answer) or
`editReviewQuestion`; both require the question to be owned and leave an
explicit provenance trail.

### 2.4 Eligibility — cumulative scope (D4 — Correction #1)
Eligible = `ACTIVE ∧ VERIFIED ∧ !excluded ∧ manualPriority ≠ IGNORE ∧
cohortDay ≤ cutoff ∧ subject match`. Subject scope: `null`/"ALL" matches
everything; a concrete scope excludes null-subject questions. `startRecallSession`
applies this scope (now for **all** modes, including review/weak).

### 2.5 Cycles = coverage (D5)
`RecallCycle` per `(userId, subject)` with `@@unique([userId, subject, cycleNumber])`,
sentinel subject `"ALL"`. `totalEligible` is fixed at session start (cumulative
scope); `seenCount` increments only for newly-stamped questions (upsert on
`UserQuestionCycleState` per (user, question, subject)); completion when
`seenCount ≥ totalEligible` → next cycle starts lazily on the next session.
**Correction #1**: per-(user, question, subject) stamps — ALL-cycle visibility
must not leak into subject cycles (explicitly tested).

### 2.6 Selector (D6)
Weighted score: `due 1.0, forgettingRisk 0.6, cycleUnseen 0.5, importance 0.25,
weakness 0.15, oldestInCycle 0.1, novelty 0.05, difficulty 0.05,
sourceRecency 0.05, clusterPriority 0.05`; penalties `recency 1.0, repeat 2.0,
cluster 0.35, cycleRepeat 0.15`; noise 0.06. `recencySoftFactorUnderCycleNeed =
0.2` softens the recency penalty while cycle-unseen (coverage beats variety).
Reasons: `cycle_unseen`, `oldest_in_cycle`, `forgetting_risk`, `difficulty` +
existing.

### 2.7 SRS (D7 — untouched scheduler)
SM-2 variant: skipped → weak recall with lighter ease hit; `OVERDUE` when
`nextDueAt` passed by > 2 days; `MASTERED` at long intervals. State is
server-authoritative; the client never sends verdicts, SRS, cycle, or
importance values.

### 2.8 Server actions & review workflow (D8)
`startRecallSession` (scope-aware, interactive transaction: cycle find-or-create,
session + events with `cycleNumber`, scope-aware stamps, completion + lazy next
cycle), `submitRecallAnswer`, `skipRecallQuestion`, `completeRecallSession`,
`getRecallSession` (resume). Review queue actions: `getReviewQueues`,
`verifyReviewQuestion` (SOURCE resolution), `editReviewQuestion`,
`rejectReviewQuestion` (reason), `splitReviewQuestion` (segment → own
fingerprints, copied links `positionInSource*10+i`, copied user states, original
ARCHIVED), `regenerateQuestionOptions`, `runVerification` (idempotent pass),
`resolveSourceConflict`. All ownership-gated (`getCurrentUser()` + Zod at
boundaries).

### 2.9 Stats (D9)
`UserQuestionState` rows are created **lazily** (first answer) — bank totals
therefore come from links (`bankTotal`), never from state counts; `unseen =
bankTotal − recalledAtLeastOnce`. Day coverage is cumulative per cohortDay
(imported/verified/recalled); subject coverage includes "Uncategorized";
analytics event window 90 days; cross-user isolation via links.

### 2.10 UI (D10)
Dashboard: stats grid (bank, unseen, due, overdue, weak, mastered, important,
needs review), coverage bar, cycle card (cycleNumber, scope, seen/total,
remaining, pct, status), day + subject coverage, last session, unseen CTA.
Learn: subject select (CANONICAL_SUBJECTS ∪ user's source subjects), cutoff for
all modes, sizes [10,20,30,50,100]. Sources: subject select + exam input on
upload, subject/exam badges. Review: tabs (needsReview, needsVerification,
conflicts, rejected, selfTest), Verify/Regenerate/Edit/Split/Reject with inline
edit form, conflict provenance banner, reject-reason input. Player: provenance
chip (`Day N · Subject · filename`), atomic-render guard, explanation + verdict.

## 3. Data model (additive migration `recall_2_0`)

New models: `QuestionSource`, `RecallQuestion`, `QuestionLink`,
`UserQuestionState`, `UserQuestionCycleState`, `RecallCycle`,
`RecallQuizSession`, `RecallQuizAnswer`. Key constraints: `RecallCycle
@@unique([userId, subject, cycleNumber])`; session carries `mode`, `cycleNumber`,
`subject`, `cutoffDay`, `quizSize`. Migration is additive; `dev.db` never reset.

## 4. Non-goals / deferred

- Legacy `src/reasoning/engine` suites have a pre-existing vitest hang — never
  run them; targeted suites only.
- Full multi-user review roles; content moderation beyond owner gates.
- Postgres switch; analytics beyond the 90-day window.

## 5. Verification summary

- 178 tests green (14 files): segmentation (14), pipeline (7, incl. MCQ-gate-at-import and conflict escalation), options-validation (25), verification chain (11), eligibility (13), cycle (15), selector (17), scheduler, stats integration (7), server-action integration (14, incl. skip path and conflict resolution), db harness.
- Review-pass fixes (2026-08-14): skip records a `skipped` signal (lighter ease hit, `timesSkipped` incremented); the AI verification batch and conflict resolution are wired into the Review UI; a source answer only grants VERIFIED at import when the options pass `validateMcqOptions`; an import-time answer conflict escalates the verified twin to `NEEDS_REVIEW` (out of the eligible pool) until an authorized review keeps the twin or accepts the source answer; `resolveSourceConflict` rejecting restores VERIFIED (no dead-end); `submitReviewAnswer` is ownership-gated and review answers no longer resolve session events; selector cluster counter double-increment removed.
- `tsc --noEmit` clean; `next build` compiles; targeted `vitest run src/lib/reasoning-recall src/server/actions src/lib/spaced-repetition` green.