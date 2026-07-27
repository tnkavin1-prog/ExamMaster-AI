# KNOWLEDGE_BASE — Permanent AI Knowledge Repository

## Project Architecture

### Key Design Principles
1. **Pure Deterministic Engine**: The reasoning engine is pure TypeScript with zero DOM, zero `Math.random`, zero `Date.now`. Everything is a function of `(generatorId, seed)`.
2. **Isomorphic**: Same code runs in browser and Node.js server.
3. **Seed is Source of Truth**: Server re-derives answers from seeds, never trusts client.
4. **SVG-First**: Figures are scene graphs serialized to SVG. No stored images.
5. **Self-Registration**: Generators import the registry and call `registerGenerator()` on module load.
6. **Validate-Before-Serve**: Every question passes through `generateQuestion()` which runs `validateInstance()` + optional generator-specific validation.

### File Path Convention
- `@/` maps to `./src/`
- Generators: `src/reasoning/engine/generators/{nv,verbal}/`
- Engine core: `src/reasoning/engine/{rng,core,scene,adaptive,validate}/`

## Coding Standards

### Naming
- Generator IDs: `nv.topic.subtype` or `v.topic.subtype` (lowercase, dot-separated)
- Functions: camelCase, descriptive
- Types: PascalCase interfaces
- Constants: UPPER_SNAKE_CASE

### Generator Contract
Every generator must implement:
```ts
interface Generator {
  id: string;           // "nv.mirror.letter"
  topic: string;        // "Mirror Images"
  subtopic: string;     // "Letter Mirror"
  examTags: string[];   // ["SSC CGL", "RRB NTPC"]
  generate(ctx: GenContext): QuestionInstance;
  predictDifficulty(params: Record<string, unknown>): number;
  validate?(instance: QuestionInstance): ValidationIssue[];
}
```

### QuestionInstance Fields
Every question MUST include: generatorId, seed, params, topic, subtopic, examTags, difficulty (continuous b), level, prompt, options (4), correctOptionId, solutionTrace, explanation, structuralHash, a11yDescription.

## Generator Architecture

### Pattern
1. Create a function `generate(ctx)` that builds a `QuestionInstance`
2. Use `ctx.rng` for all randomness (never Math.random)
3. Use `assembleOptions()` from `generators/util.ts` for option assembly
4. Include `solutionTrace` with step-by-step reasoning
5. Include `explanation` (text summary), optional `shortcut`, optional `alternativeMethod`
6. Include `structuralHash` via `structuralHash(params)`
7. Include `a11yDescription` describing the question
8. Call `registerGenerator({ id, topic, subtopic, examTags, generate, predictDifficulty, validate? })`
9. Add import to `generators/index.ts`

### Distractor Design
- Wrong options must encode common misconceptions
- Use `misconception` field in `AnswerSpec`
- Options should be similar length/style to correct answer
- All 4 options should be from the same logical category

## Difficulty Rules
- `difficulty` is a continuous float b in ~[-3, +3]
- `level` is a label: BEGINNER, EASY, MEDIUM, HARD, SSC, RRB, CPRI, EXPERT, OLYMPIAD
- Difficulty is determined by: logical complexity, number of reasoning steps, amount of distraction, similarity of options, time required
- NOT by random chance

## Randomization Rules
- Use `ctx.rng` exclusively (xoshiro128** PRNG)
- Randomize: objects, names, letters, numbers, directions, option order
- Use `rng.fork()` for independent sub-streams (e.g., per option)
- Use `rng.shuffle()` for option order
- No two consecutive questions should appear structurally identical

## SSC Standards
- Questions should feel like they were written by experienced SSC paper setters
- Use Indian names, ₹ for currency
- Use standard Indian exam phrasing ("Pointing to a photograph...", "Select the related word...")
- Avoid AI-sounding language
- 4 options (A, B, C, D), one correct
- No "All of the above" or "None of the above"

## Explanation Standards
- Step-by-step solution via `solutionTrace`
- Common mistake warning
- Shortcut method (if available)
- Alternative method (optional)
- Explanation should teach, not just reveal the answer

## Common Pitfalls
1. Forgetting to register generator in `generators/index.ts`
2. Using Math.random instead of ctx.rng
3. Forgetting structuralHash or a11yDescription
4. Creating distractors that are too obviously wrong
5. Not testing across multiple seeds (minimum 100+ seeds)
6. Forgetting that `regenerate()` runs the full retry loop — generator code must be stable
7. Scene figures extending outside viewBox (checkInBounds is currently a stub)

## Lessons Learned
- The engine was built in 7 milestones (M0-M7) by a previous AI session
- 59 generators are implemented and passing 93+ tests
- The architecture is solid — pure, deterministic, isomorphic
- Gemini AI is NOT used for reasoning (fully procedural)
- The existing docs/ folder has detailed architecture and progress docs
- Previous work used 7 parallel agents for the "within-topic depth" expansion

## Phase 1 Audit Findings (2026-07-22)

### Critical Issue: Diversity Collapse
**35.66% overall structural duplicate rate** across 59 generators × 100 seeds each.

**Generators with < 20% structural uniqueness (CRITICAL):**
- `nv.count.triangles` (4%), `nv.count.squares` (3%), `nv.count.rectangles` (5%)
- `nv.dice.opposite` (6%), `nv.embedded` (6%), `nv.dot-situation` (4%)
- `nv.completion.pattern` (12%), `nv.count.complex` (12%), `nv.cube.painted` (12%)
- `nv.figural.classification` (18%), `nv.venn.represent` (20%), `nv.cube.net` (0% struct but 18% prompt)
- `nv.paper.cutting` (43%), `nv.mirror.clock` (69%)
- `v.direction.shadow` (4%), `v.blood.photo` (8%), `v.blood-relations` (12%)
- `v.classification.semantic` (99% struct but 1% prompt), `v.coding.letter-shift` (56%)

**Root Cause**: "Template reskinning" — same logic skeleton, only surface values changed. Violates MASTER_SPECIFICATION anti-template rule.

**Generators with GOOD diversity (≥90% unique):**
- `v.series.wrong-term`, `v.series.double`, `v.series.odd-one-out`
- `v.syllogism`, `v.syllogism.possibility`, `v.analogy.mixed`
- `v.math.sign-interchange`, `v.direction.final`, `v.cube.net`
- `v.classification.number`, `v.series.wrong-term`

### Missing SSC Topics (Coverage Gap)
Per MASTER_SPECIFICATION Part 2 and docs/reasoning-engine/PLAN-within-topic-depth.md:
- **Priority 1**: Seating Arrangement (linear, circular), Floor Puzzle / Scheduling
- **Priority 2**: Input-Output Machines, Data Sufficiency, Statement-Assumption, Statement-Course of Action, Cause & Effect, Inequality / Coded Inequality
- **Priority 3**: Decision Making, Cube 3D-view from Net

### Technical Debt Confirmed
1. `checkInBounds()` stub in `validate/invariants.ts` — clipped figures could reach users
2. `selectNext()` unsafe `best!` non-null assertion (crash risk)
3. `stringDistractors()` can return < requested count (no fallback)
4. djb2 32-bit hash collision risk at scale
5. No IRT calibration job (only predicted difficulty)
6. i18n not implemented (only English)
7. No admin review queue for reported issues

### Architecture Validations
- ADR-001: Seed-based generation ✓
- ADR-002: No Gemini for reasoning ✓
- ADR-003: Rasch 1PL + Elo updates ✓
- All 93 tests pass
- Build clean (85.4 kB /reasoning route)

## Previous Session State
- Phase 0 is the starting point for this AI session
- All previous milestones (M0-M3 + M7 within-topic depth) are complete
- Remaining work: enhance generators for top-tier exam quality (per MASTER_SPECIFICATION)
