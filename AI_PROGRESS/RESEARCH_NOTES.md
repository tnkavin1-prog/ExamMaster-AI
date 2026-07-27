# Research Notes

## Status: PENDING (will be populated in Phase 2)

## Existing Research (from docs/reasoning-engine/)

### Architecture Analysis Findings (docs/reasoning-engine/00-ANALYSIS-AND-ARCHITECTURE.md)
The existing architecture document identifies these key findings:

**A1–A13 Weaknesses/Gaps:**
- A1: Image-as-asset contradiction → RESOLVED (pure function approach adopted)
- A2: Over-built infra → RESOLVED (no Redis/Celery/CDN needed)
- A3: Questions stored as rows → RESOLVED (only seeds stored)
- A4: No determinism primitive → RESOLVED (xoshiro128** PRNG)
- A5: No figure verification → RESOLVED (validation framework)
- A6: Naive distractors → RESOLVED (misconception-based)
- A7: Verbal correctness hand-waved → PARTIALLY RESOLVED (lexicon.ts exists)
- A8: Counting/dice under-specified → RESOLVED (concrete algorithms)
- A9: Vague difficulty → RESOLVED (continuous b + presets)
- A10: Declared difficulty → RESOLVED (predicted + calibrated)
- A11: Useless alt-text → RESOLVED (structural a11y)
- A12: i18n ignored → PARTIALLY RESOLVED (LocalizedText type exists)
- A13: No generator tests → RESOLVED (93+ tests)

**Locked Decisions:**
- Figures = pure render(generatorId, seed) — no stored images
- Engine is pure, deterministic, isomorphic TypeScript
- Seed is source of truth; server re-derives answer
- Store only attempted seeds + ability state
- Build inside existing ExamMaster-AI
- SVG-first rendering
- Difficulty = continuous b + exam presets
- No Gemini for reasoning

## Topics for Phase 2 Research
1. SSC CGL reasoning section — topic frequency analysis
2. SSC CHSL reasoning — comparison with CGL
3. Banking exam reasoning — unique patterns
4. Railway exam reasoning — unique patterns
5. New emerging patterns in 2023–2026 papers
6. Distractor engineering patterns used by SSC
7. Difficulty calibration across exam types
