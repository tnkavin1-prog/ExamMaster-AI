# NEXT_FUNCTIONS.md

## Phase 1 — Functions to Analyze

| Function | File | Expected Work | Priority | Dependencies | Estimated Time |
|----------|------|---------------|----------|--------------|----------------|
| `generate()` (series.ts) | generators/verbal/series.ts | Audit diversity, difficulty, explanation | High | None | 15 min |
| `generate()` (coding-plus.ts) | generators/verbal/coding-plus.ts | Audit all coding subtypes | High | None | 15 min |
| `generate()` (blood.ts) | generators/verbal/blood.ts | Audit relation logic | High | None | 15 min |
| `generate()` (logic.ts) | generators/verbal/logic.ts | Audit syllogism logic | High | None | 15 min |
| `generate()` (syllogism.ts) | generators/verbal/syllogism.ts | Audit finite-model checking | High | None | 15 min |
| `generate()` (mirror.ts) | generators/nv/mirror.ts | Audit mirror correctness | High | None | 15 min |
| `generate()` (paperfold.ts) | generators/nv/paperfold.ts | Audit fold+unfold logic | High | None | 15 min |
| `generate()` (embedded.ts) | generators/nv/embedded.ts | Audit hidden shape logic | High | None | 15 min |
| `generate()` (dice.ts) | generators/nv/dice.ts | Audit opposite-face logic | Medium | None | 15 min |
| `selectNext()` | adaptive/index.ts | Audit topic weighting | Medium | All generators | 20 min |
| `updateAbility()` | adaptive/index.ts | Audit Elo step params | Medium | None | 10 min |
| `validateInstance()` | validate/invariants.ts | Identify missing checks | Medium | None | 15 min |
| `generateQuestion()` | generate.ts | Audit retry logic | Medium | Registry | 10 min |
| `grade()` | generate.ts | Audit correctness | Medium | None | 10 min |
| `generateTestSet()` | testset.ts | Audit band matching | Medium | None | 15 min |
| `recordReasoningAttempt()` | server/actions/reasoning.ts | Audit server grading | Medium | Prisma | 15 min |
