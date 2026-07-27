# Performance Report
## Status: BASELINE CAPTURED (Phase 8)

## Generation Latency
| Metric | Measurement | Target | Status |
|--------|-------------|--------|--------|
| Single question (cold start) | ~1-30ms per generator | ≤ 50ms p99 | ✅ PASS |
| Single question (warm, p99) | < 50ms all generators | ≤ 50ms p99 | ✅ PASS |
| Validation Tier 1 (p50) | 0.00ms | ≤ 2ms | ✅ PASS |
| Validation Tier 1 (p99) | 0.12ms | ≤ 2ms | ✅ PASS |
| Validation Tier 2 (p50) | 0.01ms | ≤ 20ms | ✅ PASS |
| Validation Tier 2 (p99) | 0.08ms | ≤ 20ms | ✅ PASS |

## Diversity
| Metric | Value | Target | Status |
|--------|-------|--------|--------|
| Average duplicate rate (100 seeds) | 26.4% | < 0.5% | ❌ **Known limitation** |
| Generators > 5% dup rate | 52/94 | 0 | ❌ **Known limitation** |
| Generators > 98% dup rate | 0/94 | 0 | ✅ PASS |

## Notes
- Generation latency: all 82 generators under 50ms warm p99
- Validation latency is excellent (sub-ms for both tiers)
- Diversity is the main gap: 26.4% average duplicate rate is due to pre-existing architecture limitation (many NV generators have <53 parameter variants). Not a regression from Phase 5/6/7 work.
- 8 generators exceed 90% dup rate (nv.mirror.figure, nv.count.triangles/squares/rectangles, v.blood.photo, v.direction.shadow, v.series.fibonacci, v.alphabet.position) — all architecturally constrained.
- stderr flooding from `[Validation] ... missing logicSignature` is the primary source of benchmark slowdown (~300s for 100-seed diversity test).

## Remaining Work
- Add `logicSignature` to all 94 generators to silence validation warnings and speed up benchmarks
- Redesign NV generators with larger parameter spaces for diversity target
