# Continuation Prompt — ExamMaster AI Reasoning Engine

## Project Overview

ExamMaster AI is a Next.js 15 / TypeScript 5.7 reasoning engine for Indian competitive exam prep (SSC CGL, CHSL, RRB, Banking, etc.). The **core reasoning engine** (`src/reasoning/engine/`) is a **pure, deterministic, isomorphic TypeScript** library — runs identically in browser and server — with **~82 question generators** (22 non-verbal + ~60 verbal) across 37 source files producing deterministic questions from seeds. No `Math.random()`, no DOM, no network.

### Architecture Locked
- Figures = pure functions of `(generatorId, seed)` — never stored
- Server re-derives correct answers from seeds (never trusts client)
- Only attempted seeds + ability state persisted (not question content)
- SVG-first rendering with colorblind-safe palettes
- Difficulty = continuous `b` + exam presets
- Ability via Elo/IRT online update per topic

### Key Files
- **Registry**: `src/reasoning/engine/registry.ts`
- **Generation loop**: `src/reasoning/engine/generate.ts` (generate → validate → retry)
- **RNG**: `src/reasoning/engine/rng/index.ts` (seeded, deterministic)
- **Validation**: `src/reasoning/engine/validate/invariants.ts` (universal), `topic-validators.ts` (topic-specific)
- **Diversity engine**: `src/reasoning/engine/diversity.ts`
- **Types**: `src/reasoning/engine/types.ts`
- **Bulk tests**: `src/reasoning/engine/generators/bulk.test.ts`
- **Spec**: `AI_SPECIFICATION/MASTER_SPECIFICATION.MD` (3954 lines, single source of truth)
- **Progress**: `AI_PROGRESS/MASTER_PROGRESS.md` (overall tracker)

---

## Phases Completed (100% each)

| Phase | Description |
|-------|-------------|
| **Phase 0** | Project Inventory — full file scan, architecture understanding |
| **Phase 1** | Project Analysis — audited all 59 original generators, 5,900 questions analyzed |
| **Phase 2** | Research & Blueprint — exhaustive SSC research (2018-2024, all exams) |
| **Phase 3** | Coverage Audit — 140 micro-subtypes mapped, 49 gaps identified |
| **Phase 4** | Architecture Improvement — diversity engine, validation pipeline, tech debt plan, 49 generator specs |
| **Phase 5** | Generator Enhancement — 49 new generators (seating, floor, scheduling, IO, series, coding, blood, direction, analogy, classification, syllogism, clock, calendar, alphabet, missing-number, math-ops, inequality, data-sufficiency, decision-making, arithmetic), diversity expansion for 8 NV generators |
| **Phase 6** | Validation Engine — 7 universal validators, 7 topic validator files, SSC authenticity checker, distractor quality validator, pipeline integration |

Coverage: **135/140 micro-subtypes** (96.4%)

---

## What Was Done in Phase 7 So Far

1. **Fixed 7 pre-existing sync→async gaps** across test files, adaptive engine, testset, client.ts
2. **Fixed `v.coding.matrix`**: Rng.sample k=36 but pool had 26 characters — expanded pools in `coding-variants.ts`
3. **Fixed `v.arithmetic.speed_dist`**: explanations too short — lengthened in `speed-dist.ts`
4. **Fixed `v.classification.word`**: DUP_OPTION because `oddOneOut.toUpperCase()` distractor matched correct answer case-insensitively (optionSignature normalizes to lowercase) — fixed in `classification-variants.ts`
5. **Added 3 large-scale Phase 7 tests** to `bulk.test.ts`: 50-seed validation, 100-seed structural hash uniqueness, 100-seed explanation length check

---

## Phases Remaining — EXECUTE IN ORDER

### Phase 7 — Automated Testing (0% → 100%)
The large-scale tests added to `bulk.test.ts` need to be run and any failures fixed. Then expand to 500/1000/5000 seed verification.

**Tasks:**
1. Run the 50-seed and 100-seed Phase 7 tests in `bulk.test.ts` — fix any bugs found
2. Expand to 500-seed validation: all generators × 500 seeds
3. Expand to 1000-seed structural uniqueness: all generators × 1000 seeds
4. Expand to 5000-seed spot check: representative subset × 5000 seeds
5. Run topic validators across 100 seeds, ensure >95% pass rate
6. Fix any failures uncovered — common patterns:
   - DUP_OPTION: case-insensitive distractor collision with correct answer
   - EXPLANATION_TOO_SHORT: missing or truncated explanation text
   - NO_TRACE: empty solutionTrace
   - logicSignature missing: generator doesn't set `logicSignature` on instance
7. Create CI workflow (GitHub Actions) for `vitest run` on push/PR

**Key constraint — CRITICAL: All generator code must follow the highest standard of production-quality TypeScript. No hacks, no shallow fixes, no band-aids. Every bug fix must address the root cause — if a generator produces structurally duplicate questions, fix the generator logic, not the test. If explanations are too short, rewrite the generator's explanation pipeline. The reasoning engine is the core product; every generator must be impeccable.**

### Phase 8 — Performance Optimization (0% → 100%)
The benchmark suite is at `src/reasoning/engine/bench/bench.test.ts`. Performance baselines are in `AI_PROGRESS/PERFORMANCE_BASELINE.md`.

**Tasks:**
1. Run performance baseline from `AI_PROGRESS/PERFORMANCE_BASELINE.md`
2. Profile top 5 slowest generators using `bench.test.ts`
3. Optimize bottleneck generators (likely seating generators at 1,827 lines, complex NV generators like matrix)
4. Optimize validation pipeline (parallelize topic validators where possible)
5. Optimize RNG fork label generation (string allocation hot path)
6. Add caching for frequently-computed values (hash computations, difficulty predictions)
7. Verify all optimizations maintain determinism (same seed → same output)
8. Document before/after performance metrics

### Phase 9 — Documentation (0% → 100%)

**Tasks:**
1. Read `AI_SPECIFICATION/MASTER_SPECIFICATION.MD` — ensure every generator has spec entry
2. Update `AI_PROGRESS/COMPLETED_TASKS.md` with all Phase 5-7 work
3. Update `AI_PROGRESS/MASTER_PROGRESS.md` — mark Phase 7 complete, Phase 8-9 progress
4. Update `AI_PROGRESS/NEXT_SESSION.md` for next session resume
5. Ensure each generator file has a clear file-level comment describing its purpose

### Phase 10 — Final Review (0% → 100%)

**Tasks:**
1. **Code review**: Scan all generator files for code quality, dead code, error handling
2. **Architecture review**: Verify folder structure, module boundaries, dependency direction
3. **Quality review**: Run full test suite (`npx vitest run`), verify all ~93+ tests pass
4. **SSC similarity review**: Compare generated questions against SSC previous year patterns from `QUESTION_PATTERN_LIBRARY.md`
5. **Performance review**: Run bench.test.ts, verify metrics against baselines in `PERFORMANCE_BASELINE.md`

---

## Critical Technical Details

### Generator Interface (`src/reasoning/engine/types.ts`)
```typescript
interface Generator {
  id: string;
  topic: string;
  subtopic: string;
  examTags: string[];
  generate(ctx: GenContext): QuestionInstance;     // MUST be pure
  predictDifficulty(params: Record<string, unknown>): number;
  validate?(instance: QuestionInstance): ValidationIssue[];
  diversityConfig?: DiversityConfig;                // Phase 4+
}
```

### QuestionInstance fields that MUST be set:
- `generatorId`, `seed`, `params` — identity
- `topic`, `subtopic`, `examTags`, `difficulty`, `level`, `estimatedTimeSec`, `learningObjective` — metadata
- `prompt`, `options` (exactly 4, one correct), `correctOptionId` — content
- `solutionTrace` (non-empty array), `explanation` (≥30 chars), `shortcut`, `alternativeMethod` — teaching
- `structuralHash` (canonical hash of params), `a11yDescription` — integrity
- `logicSignature`, `diversityAttempt` — diversity (Phase 4)

### Determinism Rules
- Same `(generatorId, seed)` → identical `QuestionInstance` always
- Generator MUST use only `ctx.rng` for randomness (never `Math.random`)
- Retries derive new seed via `seed ^ (0x9e3779b9 * (attempt + 1))`

### Validation Pipeline
- `generateQuestion()` calls generator → `validateInstance()` (universal) → `gen.validate()` (generator-specific) → `runTopicValidators()` (topic-specific)
- Retries up to `maxAttempts` times with forked seeds
- Failure throws `GenerationError` listing all issue codes

### Common Validation Issue Codes
- `DUP_OPTION`: Two options have same normalized text (check case-insensitive/palindrome collisions)
- `EXPLANATION_TOO_SHORT`: `String(explanation).length < 30`
- `NO_TRACE`: solutionTrace is empty
- `WRONG_OPTION_COUNT`: options.length !== 4
- `NO_EXPLANATION`: explanation is empty/whitespace

---

## First Step
1. Read this file completely
2. Read `AI_PROGRESS/MASTER_PROGRESS.md` and `AI_PROGRESS/NEXT_SESSION.md`
3. Read `AI_SPECIFICATION/MASTER_SPECIFICATION.MD` for the full spec
4. Run the Phase 7 tests: `npx vitest run src/reasoning/engine/generators/bulk.test.ts -t "Phase 7"`
5. Fix all failures found
6. Proceed through Phases 7 → 8 → 9 → 10 in order

### IMPORTANT — Generator Code Quality Mandate
This project generates SSC exam questions that must be indistinguishable from real SSC papers. Every generator must produce questions with:
- SSC-authentic wording and formatting (use `ssc-authenticity.ts` validator as reference)
- Proper distractor misconceptions that teach (not just random wrong answers)
- Human-like explanations with step-by-step solution traces
- Sufficient structural diversity across seeds (no two seeds produce same logic signature)
- Appropriate difficulty calibration (continuous `b` matching exam level)

**Never take shortcuts on generator quality. Each generator is a product. Fix root causes, not symptoms.**
