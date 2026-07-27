# Phase 5 Batch 3 — Non-Verbal & Arithmetic Generators — Continuation Prompt

## Current Status: Phase 5 Batch 3 In Progress

### Completed So Far (Phase 5 Batches 1 & 2):
- **Batch 1 (Critical - 11 generators)**: Seating (7), Floor Puzzles (2), Scheduling (1), Input-Output (1) ✅
- **Batch 2 (High - 18 generators)**: Series variants (2), Coding variants (2), Blood puzzle (1), Direction shadow (1), Ranking interchange (1), Analogy variants (2), Classification variants (2), Syllogism variants (3), Clock/Calendar (2 - already existed), Alphabet position (1), Missing matrix (1), MathOps symbol (1) ✅

**Total: 29/49 new generators implemented**

---

## Next: Batch 3 — Medium Priority (14 generators)

### Non-Verbal Generators (13):
1. `nv.paperfold.fold` — Paper Folding (punch pattern)
2. `nv.papercut.cut` — Paper Cutting
3. `nv.count.triangles` — Counting Triangles
4. `nv.count.squares` — Counting Squares
5. `nv.embedded.figure` — Embedded Figures
6. `nv.completion.figure` — Figure Completion
7. `nv.figural.classification` — Figural Classification
8. `nv.cube.dice` — Cube & Dice
9. `nv.venn.diagram` — Venn Diagram
10. `nv.matrix.2x2` — Figure Matrix 2×2
11. `nv.figural.series` — Figural Series
12. `nv.figural.analogy` — Figural Analogy
13. `nv.dots.situation` — Dot Situation

### Arithmetic Generator (1):
14. `v.arithmetic.time_work` — Time & Work

---

## Files to Create/Modify:

### Non-Verbal Generators (in `src/reasoning/engine/generators/nv/`):
- `paperfold.ts` — Paper Folding (punch pattern)
- `papercut.ts` — Paper Cutting
- `count-triangles.ts` — Counting Triangles
- `count-squares.ts` — Counting Squares
- `embedded.ts` — Embedded Figures
- `completion.ts` — Figure Completion
- `figural-classification.ts` — Figural Classification
- `cube-dice.ts` — Cube & Dice
- `venn.ts` — Venn Diagram
- `matrix2x2.ts` — Figure Matrix 2×2
- `figural-series.ts` — Figural Series
- `figural-analogy.ts` — Figural Analogy
- `dots.ts` — Dot Situation

### Verbal Generator (in `src/reasoning/engine/generators/verbal/`):
- `time-work.ts` — Time & Work

### Registration:
- Update `src/reasoning/engine/generators/index.ts` to import all new generators

---

## Key Implementation Patterns:

### For Non-Verbal Generators:
- Return `QuestionInstance` with `stem` (Scene) and `options` (Scene[])
- Use `makeScene` from `../../scene` with `polygon`, `circle`, `translate`, `rotate`, `scale`
- Distractors: other valid patterns, rotations, mirrors, off-by-one counts
- `structuralHash` via `computeStructuralHash(generatorId, params, topic, subtopic, difficulty)`
- `diversityConfig.extractLogicSignature` for structural fingerprinting

### For Verbal Generators:
- Return `QuestionInstance` with `prompt` (string) and `options` (text)
- Use `assembleOptions`, `numericDistractors`, `stringDistractors` from `../util`
- Same structural hash & diversity config pattern

### Common Imports:
```typescript
import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step, Scene } from "../../types";
import { makeScene, polygon, circle, translate, rotate, scale } from "../../scene"; // for non-verbal
```

---

## Current Task: Paper Folding Generator (`nv.paperfold.fold`)

**File**: `src/reasoning/engine/generators/nv/paperfold.ts`

**Algorithm**:
1. Generate 1-3 random folds (V=vertical, H=horizontal, D1=diagonal TL-BR, D2=diagonal TR-BL)
2. Pick random punch position on folded paper (normalized 0..1)
3. Compute unfolded hole positions by mirroring across each fold in reverse order
4. Create folded scene (paper + fold lines + punch mark) as `stem`
5. Create answer scene (unfolded paper with all hole positions)
6. Generate distractors by varying punch position (mirrors, offsets)
7. Return QuestionInstance with stem=folded, options=answer+distractors

**Difficulty factors**: Number of folds, diagonal folds, multiple punches

**Diversity signature**: `paperfold:folds=V,H:punches=1`

---

## Test Command:
```bash
cd "C:/Users/tnkav/ExamMaster-AI" && npx tsx -e "
import { generateQuestion } from './src/reasoning/engine/generate';
import './src/reasoning/engine/generators';
const q = await generateQuestion('nv.paperfold.fold', 12345);
console.log('✓ nv.paperfold.fold');
console.log('  stem:', q.stem ? 'Scene present' : 'none');
console.log('  options:', q.options.length);
console.log('  correct:', q.correctOptionId);
"
```

---

## Next Steps After Paper Folding:
1. Paper Cutting (`nv.papercut.cut`) — similar but cut shape instead of punch
2. Counting Triangles (`nv.count.triangles`) — geometric counting
3. Counting Squares (`nv.count.squares`) — grid counting
4. Embedded Figures (`nv.embedded.figure`) — find simple shape in complex
5. Figure Completion (`nv.completion.figure`) — pattern progression
6. Figural Classification (`nv.figural.classification`) — odd one out
7. Cube & Dice (`nv.cube.dice`) — opposite/adjacent faces
8. Venn Diagram (`nv.venn.diagram`) — logical set diagrams
9. Figure Matrix 2×2 (`nv.matrix.2x2`) — 2x2 pattern
10. Figural Series (`nv.figural.series`) — pattern progression
11. Figural Analogy (`nv.figural.analogy`) — shape transformation
12. Dot Situation (`nv.dots.situation`) — region identification
13. Time & Work (`v.arithmetic.time_work`) — verbal arithmetic

---

## Reference Documents:
- `AI_PROGRESS/GENERATOR_SPECS.md` — Full specs for all 49 generators
- `AI_PROGRESS/QUESTION_PATTERN_LIBRARY.md` — Pattern definitions
- `AI_PROGRESS/QUESTION_COVERAGE_MATRIX.md` — Coverage tracking
- `src/reasoning/engine/generators/nv/mirror.ts` — Example non-verbal generator
- `src/reasoning/engine/generators/verbal/series.ts` — Example verbal generator

---

## Resume Command:
**"Continue with Batch 3 — implement Paper Folding generator first, then continue through the 14 Medium Priority generators"**