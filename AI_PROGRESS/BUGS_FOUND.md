# Bugs Found

## Post-Phase 10 — 2026-07-26

### BUG-001: Duplicate Generator ID — Startup Crash
- **Severity**: CRITICAL
- **Location**: `semantic.ts` (line 198) and `classification-variants.ts` (line 80)
- **Description**: Both files register `numberClassificationGenerator` with id `"v.classification.number"`. Both are imported in `index.ts` → `registerGenerator()` throws on duplicate, crashing the app at startup.
- **Status**: ✅ FIXED — renamed `classification-variants.ts` ID to `"v.classification.num-odd"`

### BUG-002: Dead File with Conflicting Generator ID
- **Severity**: MEDIUM
- **Location**: `nv/matrix2x2.ts`
- **Description**: `matrix2x2.ts` registers `matrix2x2Generator` with id `"nv.matrix.2x2"` — same ID as the one in `nv/matrix.ts`. `matrix2x2.ts` is NOT imported in `index.ts` (dead code), but will crash if anyone ever imports it.
- **Status**: ⚠️ PENDING MANUAL DELETION — terminal unavailable on this system; user must delete file manually

## Initial

No bugs found yet (Phase 0 — analysis only)
