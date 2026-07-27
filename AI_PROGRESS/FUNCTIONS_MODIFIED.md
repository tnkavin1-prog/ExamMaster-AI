# Functions Modified

## Phase 0 — 2026-07-22

No code functions were modified in this phase. Phase 0 is analysis + documentation only.

---

# Next Functions to Analyze (Phase 1)

| Function | File | Purpose | Expected Work | Priority |
|----------|------|---------|---------------|----------|
| All generator `generate()` functions | `src/reasoning/engine/generators/**/*.ts` | Deep quality audit | Analyze diversity, correctness, difficulty calibration | High |
| `selectNext()` | `src/reasoning/engine/adaptive/index.ts` | Audit adaptive selection | Verify topic weighting, difficulty matching | High |
| `updateAbility()` | `src/reasoning/engine/adaptive/index.ts` | Audit ability update | Verify Elo step parameters | Medium |
| `validateInstance()` | `src/reasoning/engine/validate/invariants.ts` | Audit validation | Identify missing checks | Medium |
| `generateQuestion()` | `src/reasoning/engine/generate.ts` | Audit generation loop | Verify retry logic, seed derivation | Medium |
| `grade()` | `src/reasoning/engine/generate.ts` | Audit grading | Verify correctness | Medium |
| `generateTestSet()` | `src/reasoning/engine/testset.ts` | Audit test generation | Verify topic diversity, band matching | Medium |
| `recordReasoningAttempt()` | `src/server/actions/reasoning.ts` | Audit server grading | Verify seed-based re-derivation | Medium |
