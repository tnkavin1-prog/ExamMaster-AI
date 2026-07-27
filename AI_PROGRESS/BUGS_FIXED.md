# Bugs Fixed

## Post-Phase 10 — 2026-07-26

### Fix 1: Duplicate Generator ID — Startup Crash
- **Bug**: BUG-001 — `semantic.ts` and `classification-variants.ts` both registered `"v.classification.number"`
- **Impact**: App would crash at startup when both files are imported via `index.ts`
- **Fix**: Renamed `classification-variants.ts` generator ID from `"v.classification.number"` → `"v.classification.num-odd"`
- **Also**: Added `"v.classification.num-odd"` to `validate/topics/verbal-core.ts` validator list
- **Files**: `classification-variants.ts`, `verbal-core.ts`

## Phase 7 — 2026-07-23
- Fixed NV test async/await bug
- Fixed ranking-interchange const→let
- Fixed EXPLANATION_TOO_SHORT (ds.ts)
- Fixed Rng.pick empty array (mixture.ts, scheduling.ts)
- Fixed DIFFICULTY_OUT_OF_RANGE (completion-complex.ts)
