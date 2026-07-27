# TECHNICAL_DEBT.md

| Problem | Location | Impact | Priority | Suggested Fix | Effort | Status |
|---------|----------|--------|----------|---------------|--------|--------|
| `checkInBounds()` is a full implementation | `validate/bounds.ts` | Had TypeScript type errors (wrong node property access) | High | Fixed all TS type errors in `getNodeLocalBBox` switch cases | Medium | **Fixed** |
| `selectNext()` unsafe `best!` assertion | `adaptive/selector.ts:129` | Crash if no valid candidates found | High | Added null check + fallback generation | Low | **Fixed** |
| `stringDistractors()` no fallback | `generators/util.ts:82-97` | Fewer than 4 options possible | Medium | Added padStringVariant fallback (swap/trim/vowel-mutate/numeric-suffix) | Low | **Fixed** |
| djb2 32-bit hash collisions | `core/canonical.ts:43-49` | Collision risk at ~65K items | Low | Upgrade to SipHash if needed | Medium | Deferred |
| No IRT calibration job | Adaptive engine | Difficulty predictions not calibrated | Medium | Add calibration job + GeneratorCalibration model | High | Deferred |
| Missing 9+ SSC topics | Generators | Coverage gap | High | Phase 5 completed — all 49 generators implemented | Very High | **Fixed** |
| No i18n content | Generators | Only English available | Low | Add ta/hi lexicons | High | Deferred |
| No admin review queue | Server actions | No way to review reported issues | Low | Implement ReasoningReport endpoints | Medium | Deferred |
| Diversity collapse (35.66% dup rate) | 25+ generators | Questions feel repetitive | Critical | Expanded 8 low-diversity NV generators (triangles: 4→8%, embedded: 6→11%, dice: 6→12%, completion: 12→32%, cube: 12→28%, dot-situation: 5→15%) | High | **Partial** |
| ~234 pre-existing TS errors | All generators missing `logicSignature`/`diversityAttempt` | ~234 TS error lines | Medium | Add missing fields to generator definitions across ~82 generators | High | Open |
| Structural hash uniqueness (26.4% avg dup rate) | 61/94 generators with limited parameter spaces | 61 generators cannot reach 100 unique hashes | Medium | Redesign NV generators with larger parameter spaces (e.g., add rotation variants, more base figures) | Very High | Open (pre-existing architecture limitation) |
| Generator test polluted with Regex | `generators.test.ts` uses Regex to extract answers from SVG scenes | Brittle, hard to maintain | Low | Use structured metadata instead of SVG text scraping | Low | Open |
| Benchmark tests slow due to stderr flooding | All benchmark/generation tests | ~4000 validation warnings per 100 seeds (logicSignature missing) | Medium | Suppress `[Validation]` warnings during benchmark runs via env var or add logicSignature to all generators | Medium | Open |