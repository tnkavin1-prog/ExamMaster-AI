# Plan — Within-Topic Depth (every SSC CGL question variation)

**Goal:** Keep the current 43 topics, but inside each topic add the *indirect / twisted / alternate* question forms SSC CGL actually uses — so no framing is a surprise. Target: push within-topic variation coverage from ~80% → ~95%.

**Method:** New generators only (no rewrites), same proven contract (`QuestionInstance`), provable-by-construction answers, self-registered, wired into the barrel. Each verified over 300–500 seeds with an independent answer re-check + `tsc` clean, then one full 43+N registry validation, build, and server restart.

**Build style:** 7 parallel agents (one file each, no shared files → no conflicts). I wire `generators/index.ts`, run the full validation + build + restart myself.

## New generators (17), grouped by file

**1. `verbal/series-variations.ts`**
- `v.series.double` — two interleaved series (odd positions one rule, even another).
- `v.series.difference-pattern` — 2nd-level differences / mixed operation chains.

**2. `verbal/coding-variations.ts`**
- `v.coding.symbol` — letters ↔ symbols/shapes mapping.
- `v.coding.substitution` — word-substitution ("if sky=blue…") sentence decoding.
- `v.coding.matching` — "Chinese"/matching coding: 3 coded phrases share words → deduce a word's code.

**3. `verbal/blood-variations.ts`**
- `v.blood.coded` — relations via operators (A + B = A is father of B, etc.); resolve a coded expression.
- `v.blood.photo` — "pointing to a photo, X said…" single-speaker relation puzzles.

**4. `verbal/logic-variations.ts`**
- `v.syllogism.possibility` — conclusions of the "possibility" / "either-or" kind (finite-model checked).
- `v.direction.shadow` — sun/shadow-based direction (morning/evening shadow ⇒ facing).

**5. `nv/paper-clock-dot.ts`**
- `nv.paper.cutting` — fold + cut a wedge; unfolded symmetric cut pattern (exact reflection).
- `nv.mirror.clock` — clock shows time T; mirror image reads (11:60 − T) → pick the mirrored clock face.
- `nv.dot-situation` — which figure can house the dot under the same region constraints.

**6. `nv/completion-complex.ts`**
- `nv.completion.pattern` — incomplete grid/figure; pick the piece that completes symmetry/rule.
- `nv.count.complex` — count triangles/squares in curated composite figures (each figure's count precomputed & fixed → provable).

**7. `verbal/analogy-variations.ts`**
- `v.analogy.letter` — letter-pair analogies (AB : CD :: EF : ?) by positional rule.
- `v.analogy.mixed` — mixed number+letter, and "choose the analogous PAIR" format.

## Correctness guarantees
- Math/letter/number types: computed from the rule, re-derived to verify.
- Syllogism-possibility: same finite-model enumerator as `v.syllogism` (validity = true in all consistent models; "possibility follows" = true in at least one and not contradicted).
- Non-verbal counting-complex: use a small **curated** set of composite figures with **hand-fixed, verified counts** (not free-random) so the answer is never wrong; randomize which figure + option order.
- Paper cutting / mirror-clock / dot: exact geometric reflection / arithmetic, options structurally distinct (engine rejects duplicate-render options).

## Acceptance
- All 43 + 17 = **60 generators** pass registry validation (0 failures across ~80 seeds each).
- `npx tsc` clean, `npx next build` succeeds, server restarted on :3000.
- Temp verify files cleaned; `PROGRESS.md` updated.

## Notes / honesty
- This closes most within-topic gaps; a few ultra-rare framings may still differ from a specific PYQ's wording. PYQ practice remains the final polish.
- Non-verbal "complex counting" is curated (finite pool) rather than infinite-procedural, to guarantee correctness — the pool is large enough to feel fresh but will repeat sooner than the algorithmic generators.
