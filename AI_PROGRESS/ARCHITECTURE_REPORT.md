# Architecture Report

## Status: Phase 1 Complete — Deep Audit Findings

## Architecture Strengths (Confirmed)
1. **Pure Deterministic Engine**: xoshiro128** PRNG, no side effects, fully reproducible
2. **Isomorphic Design**: Same code runs in browser and server
3. **Seed-Based Architecture**: No stored images/questions, infinite unique questions
4. **Server-Authoritative Grading**: Never trusts the client
5. **Structural Hashing**: Duplicate detection on logic, not pixels
6. **Colorblind-Safe Palettes**: Okabe-Ito derived, theme-aware
7. **Universal Validation**: 7 invariants enforced on every instance
8. **Adaptive Difficulty**: Rasch model with Elo-style updates
9. **Modular Registry**: Self-registering generators, easy to add/remove
10. **93 Tests Passing**: Including property-based tests with fast-check

## Critical Issues Found in Phase 1 Audit

### 🔴 CRITICAL: Diversity Collapse (35.66% overall duplicate rate)
The 59 generators show alarmingly low structural diversity across 100 seeds each:

| Generator | Structural Uniqueness | Prompt Uniqueness | Root Cause |
|-----------|---------------------|------------------|------------|
| `nv.count.triangles` | **4%** | 1% | Only 1 figure template (cevian fan), only C(s+1,2) formula |
| `nv.count.squares` | **3%** | 1% | Single grid formula, no variation in figure |
| `nv.count.rectangles` | **5%** | 1% | Same issue |
| `nv.dice.opposite` | **6%** | 1% | Only 6 possible states (faces 1-6) |
| `nv.embedded` | **6%** | 1% | Tiny template pool |
| `nv.dot-situation` | **4%** | 4% | Very limited figure pool |
| `nv.completion.pattern` | **12%** | 1% | Small curated set |
| `nv.count.complex` | **12%** | 2% | Curated figures only (12) |
| `nv.cube.painted` | **12%** | 12% | Fixed formulas only |
| `nv.figural.classification` | **18%** | 1% | Few base patterns |
| `nv.venn.represent` | **20%** | 20% | Only 3 set combinations |
| `v.direction.shadow` | **4%** | 39% | Only 8 states (4 dirs × 2 times) |
| `v.blood.photo` | **8%** | 8% | Only 8 photo templates |
| `v.blood-relations` | **12%** | 0% | Fixed family tree, limited query templates |

**Generators with GOOD diversity (≥90% unique):**
- `v.series.wrong-term`, `v.series.double`, `v.series.odd-one-out` (1-2% dups)
- `v.syllogism`, `v.syllogism.possibility` (0-3% dups)
- `v.analogy.mixed` (2% dups)
- `v.math.sign-interchange` (1% dups)
- `v.direction.final` (8% dups, 0 prompt dups)
- `v.cube.net` (0% struct dups, 18% prompt dups)
- `v.classification.number` (0% struct dups, 1% prompt dups)

### 🟡 HIGH: Structural Hash Collisions vs Prompt Collisions
Many generators have **high structural duplicate rates** (same logic structure) but **low prompt duplicate rates** — meaning the *logic skeleton* repeats while surface text varies. This is a "template reskinning" problem the MASTER_SPECIFICATION explicitly forbids.

### 🟡 HIGH: Missing SSC Topics (Coverage Gap)
Per MASTER_SPECIFICATION Part 2 & docs/reasoning-engine/PLAN-within-topic-depth.md, these are MISSING:
- Seating Arrangement (linear, circular) — **Priority 1**
- Floor Puzzle / Scheduling — **Priority 1**
- Input-Output Machines — **Priority 2**
- Data Sufficiency — **Priority 2**
- Statement-Assumption — **Priority 2**
- Statement-Course of Action — **Priority 2**
- Cause & Effect — **Priority 2**
- Decision Making — **Priority 3**
- Inequality / Coded Inequality — **Priority 2**
- Cube 3D-view from Net — **Priority 3**

### 🟡 MEDIUM: Technical Debt
1. `checkInBounds()` in `validate/invariants.ts` is a stub — clipped figures could reach users
2. `selectNext()` unsafe `best!` non-null assertion (crash risk)
3. `stringDistractors()` can return < requested count (no fallback)
4. djb2 32-bit hash has collision risk at scale
5. No IRT calibration job implemented (only predicted difficulty)
6. i18n not implemented (only English)
7. No admin review queue for reported issues

### 🟢 LOW: Architectural Decisions Validated
- ADR-001: Seed-based generation ✓
- ADR-002: No Gemini for reasoning ✓
- ADR-003: Rasch 1PL + Elo updates ✓

## Recommendations for Phase 2+

### Immediate (Before Phase 5 Generator Enhancement)
1. **Fix diversity engines** for high-duplicate generators:
   - Add parameter dimensions to `count.triangles/squares/rectangles` (multiple figure types)
   - Expand `dice.opposite` to multi-view dice, non-standard dice
   - Expand `blood.photo` template pool from 8 to 50+
   - Replace `count.complex` curated set with procedural generators
   - Add more `figural.classification` base patterns

2. **Fix validation gaps**:
   - Implement real `checkInBounds()` using rendered SVG bounds
   - Add null-check in `selectNext()`
   - Add fallback to `stringDistractors()`

### Phase 2 (Research & Blueprint)
- Complete SSC topic blueprint with all missing topics
- Define micro-subtypes for each missing topic
- Design generator architectures for new topics

### Phase 5 (Generator Enhancement)
- Systematically enhance every high-duplicate generator
- Target: < 5% structural duplicate rate for all generators
- Target: 100% coverage of SSC blueprint topics

## Architecture Score: TBD (Phase 10)