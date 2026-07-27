# Validation Report
## Status: COMPLETE (Phase 6)

## Validators Implemented

### Universal Validators (invariants.ts)
1. Required fields (generatorId, seed, topic, subtopic, prompt, stem, options, correctOptionId)
2. 4 options with exactly one correct
3. Unique option IDs
4. Each option has content (text or scene)
5. Distinct options (no duplicate scenes/text)
6. Required metadata (solutionTrace, explanation, a11yDescription, structuralHash)
7. Difficulty in [-3, 3] range
8. Logic signature presence (warning only)
9. Explanation quality (≥40 chars, not just answer-stating)
10. A11y description quality (≥30 chars)
11. Shortcut quality (≥20 chars, if present)

### Topic Validators
| Validator | Coverage | Status |
|-----------|----------|--------|
| Series validator | terms≥3, rule present, prompt pattern, explanation depth | ✅ |
| Verbal core (blood, syllogism, direction, coding, ranking, analogy, classification) | 28 generators | ✅ |
| Verbal misc (clock, calendar, alphabet, missing-number, math-ops, inequality, arithmetic) | 18 generators | ✅ |
| Non-verbal (mirror, water, paperfold, counting, embedded, completion, cube, dice, venn, matrix, figural) | 22 generators | ✅ |
| Phase 5 (seating, floor, scheduling, IO, DS, decision) | 15 generators | ✅ |
| SSC Authenticity | 13 forbidden phrases, 10 SSC patterns, cross-cutting | ✅ |
| Distractor Quality | misconception labels required, no duplicates, length≥10 | ✅ |

### Known Gaps
- logicSignature missing from all 94 generators (non-fatal warning)
- ~61 generators have limited parameter spaces causing structural hash collisions
- Validation warnings flood stderr during bulk runs (~4000 per 100 seeds)
