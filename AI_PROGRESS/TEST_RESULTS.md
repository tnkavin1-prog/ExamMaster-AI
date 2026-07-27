# Test Results
## Status: COMPLETE (Phase 7)

## Core Tests (all passing)
| Test Suite | Tests | Status |
|------------|-------|--------|
| RNG (rng.test.ts) | 9/9 | ✅ PASS |
| SVG rendering (svg.test.ts) | 8/8 | ✅ PASS |
| Geometry (geometry.test.ts) | 11/11 | ✅ PASS |
| Adaptive (adaptive.test.ts) | 9/9 | ✅ PASS |
| NV Generators (generators.test.ts) | 42/42 | ✅ PASS |
| Validation (validate.test.ts) | 6/6 | ✅ PASS |
| Missing Number (missing-number.test.ts) | 500/500 | ✅ PASS |

## Bulk Tests (Phase 7)
| Test | Scope | Status |
|------|-------|--------|
| 4-option correctness | 5 seeds × 94 gens | ✅ PASS |
| Structural hash + explanation | 1 seed × 94 gens | ✅ PASS |
| Deterministic regeneration | 1 seed × 94 gens | ✅ PASS |
| Universal validation | 20 seeds × 94 gens | ✅ PASS |
| 50-seed no-error generation | 50 seeds × 94 gens | ✅ PASS |
| 500-seed no-error generation | 500 seeds × 94 gens | ✅ PASS |
| 100-seed explanation length | 100 seeds × 94 gens | ✅ PASS |
| 100-seed structural hash uniqueness | 100 seeds × 94 gens | ❌ 61/94 fail (known limitation) |

## Benchmark Tests (Phase 8)
| Test | Status |
|------|--------|
| Generation latency (warm p99 < 50ms) | ✅ PASS |
| Validation Tier 1 (p99 < 10ms) | ✅ PASS (0.12ms) |
| Validation Tier 2 (p99 < 50ms) | ✅ PASS (0.08ms) |
| Diversity (> 98% dup rate = broken) | ✅ PASS (0 broken) |

## Bug Fixes Applied
| Bug | Generator | Fix |
|-----|-----------|-----|
| Async/await missing | nv/generators.test.ts | Added await to all generateQuestion/grade calls |
| const trace assignment | ranking-interchange.ts | const → let |
| EXPLANATION_TOO_SHORT (2 cases) | verbal/ds.ts | Expanded explanations past 40 chars |
| Rng.pick empty array (alligation) | verbal/mixture.ts | Added fallback meanCandidates |
| DIFFICULTY_OUT_OF_RANGE | nv/completion-complex.ts | Clamped predictDifficulty to [-3, 3] |
| Rng.pick empty array (scheduling) | verbal/scheduling.ts | Guarded 6 filtered picks with length checks |
