# Reasoning Engine — Progress Tracker

> **Resume here.** Read `00-ANALYSIS-AND-ARCHITECTURE.md` first, then continue at the
> first unchecked item below. Update the checkboxes as you go.

**Last updated:** M0 engine + M1 non-verbal + M2 verbal generators + **M3 adaptive engine + persistence** COMPLETE. 24 generators (68 vitest tests pass), `/reasoning` route live with adaptive difficulty + mastery tracking + streak + daily XP.

## CURRENT STATE (fully playable + adaptive)
- **24 generators** validated & building. Run `npm test` (68 pass) or `npx next build` → `/reasoning` route (38.8 kB).
- **Adaptive engine:** per-topic ability tracking (Rasch 1PL), Elo-style updates after each answer, question selection targeting ~75% success + weak/least-seen topics. Tested (9 adaptive tests pass, including convergence + weak-topic targeting).
- **Persistence (Prisma):** `ReasoningAttempt` (seed + outcome, never content), `ReasoningAbility` (per-topic theta/attempts/accuracy). Server actions `recordReasoningAttempt` (re-derives correctness from seed, updates ability, awards XP/streak/daily) + `getReasoningProfile` (abilities, streak, weak topics).
- **Quiz UI:** topic picker with adaptive ON/OFF toggle, keyboard A–E/Enter, live mastery bars (0–100% per topic), day-streak + today-count panel, XP earned per question (2 base + 6 correct + difficulty bonus). Every answer persists + updates your ability estimate for that topic. Figures theme-aware SVG.
- **Non-verbal (10):** mirror, water, matrix.3x3, count.triangles, figural.series, figural.analogy, figural.classification, dice.opposite, paperfold.punch, embedded.
- **Verbal (14):** series.number/letter/alphanumeric, coding.letter-shift, direction.distance, ranking.row, analogy.number, clock.angle, calendar.day, syllogism, blood-relations, classification.semantic/number, analogy.semantic.
- **25-Question Test mode:** start screen has a Practice/Test toggle; Test mode shows an **Easy / Medium / Hard / Mixed** difficulty selector BEFORE generating. Builds a fixed 25-Q set in the chosen band (`testset.ts`, difficulty-band mapped, topic variety, deduped), with Prev/Next + a question palette + count-up timer, Submit, and a results screen (score, accuracy, time, per-topic breakdown, per-question review with explanations). Each answer persists via `recordReasoningAttempt`. 74 vitest tests pass.
- **Negative marking (SSC-style):** Test mode scores +2 correct / −0.5 wrong / 0 skipped. Scheme shown on setup, during the test, and in results (net marks / 50 + correct/wrong/skipped breakdown).
- **Counting Figures now full:** `nv.count.triangles` + `nv.count.squares` (Σ(n−k+1)²) + `nv.count.rectangles` (C(r+1,2)·C(c+1,2)) — all exact, tested against known values.
- **Mirror variety:** `nv.mirror.letter` + `nv.mirror.figure` (asymmetric shape mirror, random orientation).
- **27 generators total.** 92 vitest tests pass. Build ~43.6 kB /reasoning route.
- **SSC CGL GI expansion (+7 → 34 generators):** `v.math.symbol-substitution`, `v.math.sign-interchange` (BODMAS/interchange), `v.coding.number`, `v.coding.conditional`, `v.missing-number`, `nv.venn.represent` (fixed an answer-leak in scene labels), `v.statement-conclusion` (finite-model checked).
- **SSC CGL GI completion (+9 → 43 generators):** `v.dictionary-order`, `v.word-formation`, `v.alphabet-test`, `v.arithmetic.ages`, `v.series.wrong-term`, `v.series.odd-one-out`, `nv.cube.painted` (8/12(n−2)/6(n−2)²/(n−2)³ formulas), `nv.cube.net` (opposite-face), `v.direction.final`. Each agent-verified 300–500 seeds with independent re-check.
- **FULL VERIFICATION:** all **43 generators** pass registry validation (**3,440 instances, 0 failures**); tsc clean; build 64.9 kB /reasoning route; server restarted. SSC CGL General Intelligence & Reasoning syllabus now essentially fully covered.
- **Within-topic DEPTH (+16 → 59 generators):** series (double/interleaved, difference-pattern); coding (symbol, substitution, matching/"Chinese" — uniqueness enforced); blood (coded operators, pointing-to-photo); syllogism-possibility (+ either-or, capped to 4 options) & direction-shadow; analogy (letter-pair, mixed/choose-the-pair); non-verbal paper-cutting, mirror-clock, dot-situation, pattern-completion, complex-figure counting (12 curated verified figures). Fixed 2 answer-leak bugs (paper-cutting + completion scene labels) same class as the earlier Venn leak, and a 5→4 option-count bug in syllogism-possibility. All **59 generators** pass registry validation (**4,720 instances, 0 failures**); 93 vitest tests pass; tsc clean; build 85.4 kB; server restarted. SSC CGL GI within-topic variation coverage now ~95%.
- **Still deferred (nice-to-have):** cube 3D-view from net, analytics heatmap over time, i18n ta/hi, banking-specific puzzle/seating/inequality/input-output types.
- **Deferred:** Analytics heatmap over time, i18n ta/hi, more generator types (seating/floor puzzles, input-output, data sufficiency, statement-assumption, painted cube).

---

## Decisions locked
- [x] Figures = pure `render(generatorId, seed, params)` — **no stored images, no CDN, no PNG/JPEG**.
- [x] Engine is pure, deterministic, isomorphic TypeScript (`Math.random` / `Date.now` banned inside it).
- [x] Seed is the source of truth; server re-derives the answer (never trusts the client).
- [x] Store only attempted **seeds** + ability state (no question rows, no image blobs).
- [x] Build **inside** existing `ExamMaster-AI` (Next 15 / Prisma / Zustand / Tailwind / shadcn). No Gemini for reasoning.
- [x] SVG-first rendering (Canvas only for water ripple). Konva/Fabric rejected.
- [x] Difficulty split into continuous `b` + exam-preset config. Ability via Elo online + IRT 2PL offline.

## Analysis findings logged
- [x] A1–A13 weaknesses/gaps documented in the architecture file with fixes.
- [x] Missing question types added to the registry catalogue (clocks, calendars, input-output, data-sufficiency, painted cube, syllogism+Venn, etc.).

---

## Build milestones

### M0 — Engine foundation  ✅ COMPLETE (28 tests passing)
- [x] `src/reasoning/engine/rng/` — seeded PRNG (`int/float/pick/shuffle/weighted/fork`) + tests
- [x] `src/reasoning/engine/core/` — geometry/vector primitives + transforms + path builder + canonical normalize/hash
- [x] `src/reasoning/engine/scene/` — scene-graph types + deterministic SVG serializer + CB-safe palettes
- [x] Generator contract type (`QuestionInstance`) + registry
- [x] `validate/` invariant framework (one-correct, distinct options, content present, in-bounds)
- [x] Test harness: Vitest + fast-check + SVG golden snapshots (`npm test`)
- [x] Self-solve via `grade(generatorId, seed)` — server re-derives answer (per-generator self-solve tests land with M1)

**Run tests:** `cd ExamMaster-AI && npm test`
**Note:** `prisma generate` postinstall can EPERM on Windows if `next dev` is running — stop the dev server or run `npx prisma generate` separately. Does not affect engine/tests.

### M1 — Non-verbal vertical slice (PRIORITY)  — 4 generators done (59 tests passing)
- [x] `nv.mirror.letter` — horizontal reflection; traps water/180/original
- [x] `nv.water.letter` — vertical reflection + waterline cue; traps mirror/180/original
- [x] `nv.matrix.3x3` — glyph rotated by column step + row offset; traps over/under-rotate + mirror
- [x] `nv.count.triangles` — cevian-fan, PROVABLE count C(s+1,2); numeric distractors = real counting errors
- [ ] `nv.paperfold.punch` · [ ] `nv.embedded` · [ ] `nv.matrix.2x2` (figural analogy/series next)
- [x] Pattern established: generate + predictDifficulty + solutionTrace + shortcut + altMethod + a11y + self-register + property/self-solve tests
- Engine type-checks clean under strict TS. `npm test` → 59 passing.
- Scene builder helpers: `scene/build.ts` (group/glyph/Transforms/squareScene)
- Generators self-register via `generators/index.ts` (import once at app startup)

### M2 — Verbal core
- [ ] Typed lexicon (en) — categories + verified relations
- [ ] series (number/letter/alphanumeric) · analogy (semantic/number) · coding
- [ ] blood-relations · direction-sense · classification · syllogism(+Venn render)

### M3 — Adaptive + difficulty
- [ ] Ability model (`θ` per topic) + online Elo update
- [ ] Selection policy (target 70–80% success) + anti-repetition (structural hash)
- [ ] Exam presets (SSC/RRB/CPRI/Bank-PO/Adaptive/Olympiad)

### M4 — App integration
- [ ] Prisma migration: `ReasoningAttempt`, `ReasoningAbility`, `GeneratorCalibration`, `ReasoningReport`
- [ ] `/reasoning` routes + question UI (keyboard + a11y) + Zustand session store
- [ ] Endpoints: `next` · `grade` · `explain` · `report` · `analytics`

### M5 — Analytics & learning
- [ ] Topic heatmap + weakness detection (reuse host analytics)
- [ ] PYQ-distribution presets · leaderboards/streaks (reuse gamification) · seed-based bookmarks

### M6 — Calibration & hardening
- [ ] IRT 2PL calibration job → `GeneratorCalibration`
- [ ] Duplicate-detection sweep (structural hash) · i18n ta/hi · a11y audit · perf pass
- [ ] Admin review queue for `ReasoningReport`

### M7 — Remaining generators
- [ ] cubes/dice/painted-cube · input-output · clocks · calendars · data-sufficiency
- [ ] seating/floor puzzles · dot-situation · shape-assembly · rule-detect · remaining catalogue

---

## Notes / scratchpad
- Open questions (non-blocking) are in §6 of the architecture file.
- When resuming: `cd ExamMaster-AI`, confirm `npm install` works, then start at M0.
