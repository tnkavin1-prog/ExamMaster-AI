# Next Files to Edit

## Phase 1 — Project Analysis

After Phase 0 completes, these files need deep analysis in Phase 1:

### Priority 1 — Critical (Reasoning Engine Core)
| File | Purpose | Priority | Expected Changes | Dependencies |
|------|---------|----------|-------------------|-------------|
| `src/reasoning/engine/generators/verbal/series.ts` | Audit series generator quality | High | Analyze question diversity, identify gaps | None |
| `src/reasoning/engine/generators/verbal/coding-plus.ts` | Audit coding generator | High | Analyze coverage of all coding subtypes | None |
| `src/reasoning/engine/generators/verbal/blood.ts` | Audit blood relations | High | Analyze coded + photo variants | None |
| `src/reasoning/engine/generators/verbal/logic.ts` | Audit syllogism + statement-conclusion | High | Analyze completeness | None |
| `src/reasoning/engine/generators/nv/mirror.ts` | Audit mirror image generator | High | Analyze letter + figure variants | None |
| `src/reasoning/engine/generators/nv/paperfold.ts` | Audit paper folding | High | Verify correctness | None |
| `src/reasoning/engine/generators/nv/embedded.ts` | Audit embedded figures | High | Analyze variation | None |

### Priority 2 — Important
| File | Purpose | Priority | Expected Changes | Dependencies |
|------|---------|----------|-------------------|-------------|
| `src/reasoning/engine/generators/verbal/direction-final.ts` | Audit direction sense | Medium | Analyze shadow variant | None |
| `src/reasoning/engine/generators/verbal/math-ops.ts` | Audit math operations | Medium | Verify all subtypes | None |
| `src/reasoning/engine/generators/nv/dice.ts` | Audit dice generator | Medium | Analyze correctness | None |
| `src/reasoning/engine/generators/nv/figural-series.ts` | Audit figural series | Medium | Analyze variation depth | None |

### Priority 3 — Supporting
| File | Purpose | Priority | Expected Changes | Dependencies |
|------|---------|----------|-------------------|-------------|
| `src/reasoning/engine/adaptive/index.ts` | Audit adaptive engine | Medium | Analyze selection quality | All generators |
| `src/reasoning/engine/validate/invariants.ts` | Audit validation | Medium | Strengthen checks | None |
| `src/reasoning/engine/generate.ts` | Audit generation pipeline | Medium | Verify retry logic | Registry |
