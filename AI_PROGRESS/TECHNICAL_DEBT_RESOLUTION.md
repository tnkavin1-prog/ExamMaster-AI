# Technical Debt Resolution Plan

**Status: DESIGN PHASE — For Review & Approval**
**Phase: 4 — Architecture Improvements**
**Priority: HIGH (enables Phase 5 quality gates)**
**Date: 2026-07-23**

---

## Problem Statement

**Phase 1 Finding (TECHNICAL_DEBT.md)**: 10 critical/high technical debt items blocking quality and maintainability:

| ID | Item | Priority | Impact |
|----|------|----------|--------|
| TD-01 | **Diversity Collapse** — 35.66% structural duplicate rate | Critical | Blocks Phase 5 |
| TD-02 | **Validation Gaps** — Only 7 universal checks, no topic-specific | High | Enables Phase 6 |
| TD-03 | **Missing Generators** — 49 micro-subtypes uncovered | High | Blocks Phase 5 |
| TD-04 | **checkInBounds()** — Stub implementation, no real bounds checking | Medium | Rendering bugs |
| TD-05 | **selectNext()** — Hardcoded in adaptive, not pluggable | Medium | Adaptive inflexible |
| TD-06 | **RNG Fork Patterns** — Inconsistent fork() usage across generators | Medium | Non-determinism risk |
| TD-07 | **Generator Drift** — Some generators diverge from contract | Medium | Type safety |
| TD-08 | **Explanation Quality** — Template-heavy, not logic-derived | Medium | SSC authenticity |
| TD-09 | **Test Coverage** — 93 tests pass but no diversity/SSC tests | Low | Regression risk |
| TD-10 | **Documentation Drift** — Spec vs implementation gaps | Low | Onboarding |

**This document addresses TD-04, TD-05, TD-06, TD-07 (code-level debt).**

---

## TD-04: checkInBounds() — Real Implementation

### Current State (`validate/invariants.ts:113-123`)

```typescript
function checkInBounds(
  scene: { width: number; height: number; nodes: unknown },
  where: string,
  issues: ValidationIssue[],
): void {
  // Lightweight bound check via rendered numeric extraction would be heavy;
  // generators are expected to lay out within bounds. We assert positive size.
  if (scene.width <= 0 || scene.height <= 0) {
    issues.push({ code: "BAD_VIEWBOX", message: `${where}: non-positive viewBox` });
  }
}
```

**Problem**: Only checks positive viewBox. No actual bounds checking of rendered geometry.

### Required Behavior

For every node in a Scene, verify:
1. All coordinates lie within `[0, width]` × `[0, height]`
2. Text doesn't overflow (fontSize + padding < cell bounds)
3. Transformed glyphs stay in viewBox

### Implementation Plan

```typescript
// src/reasoning/engine/validate/bounds.ts (NEW)

import { checkInBounds } from "./bounds";

interface BoundsCheckResult {
  inBounds: boolean;
  violations: Array<{ node: SceneNode; reason: string }>;
}

/**
 * Recursively compute absolute bounds of a scene node, accounting for
 * transform matrices (translate, rotate, scale, mirror).
 */
function computeNodeBounds(node: SceneNode, parentTransform: Mat = identity()): BBox {
  const localTransform = node.transform ?? identity();
  const worldTransform = multiply(parentTransform, localTransform);
  
  switch (node.kind) {
    case "rect":
    case "circle":
    case "ellipse":
    case "line":
    case "path":
      // Transform primitive geometry bounds
      return transformBounds(getPrimitiveBounds(node), worldTransform);
    case "text":
      // Approximate text bounds: width ≈ fontSize * charCount * 0.6
      return transformBounds(approxTextBounds(node), worldTransform);
    case "group":
      // Union of children bounds
      let union: BBox | null = null;
      for (const child of node.children) {
        const childBounds = computeNodeBounds(child, worldTransform);
        union = union ? mergeBounds(union, childBounds) : childBounds;
      }
      return union ?? { x: 0, y: 0, w: 0, h: 0 };
    case "glyph":
      // Glyph is a path; delegate to path bounds
      return computeNodeBounds({ ...node, kind: "path" }, worldTransform);
  }
}

export function checkInBounds(
  scene: Scene,
  where: string,
  issues: ValidationIssue[],
  tolerance = 2, // pixels tolerance for floating point
): void {
  if (scene.width <= 0 || scene.height <= 0) {
    issues.push({ code: "BAD_VIEWBOX", message: `${where}: non-positive viewBox` });
    return;
  }
  
  const viewBox: BBox = { x: -tolerance, y: -tolerance, w: scene.width + 2 * tolerance, h: scene.height + 2 * tolerance };
  
  for (const node of scene.nodes) {
    const bounds = computeNodeBounds(node);
    if (!boundsIntersect(viewBox, bounds)) {
      issues.push({
        code: "OUT_OF_BOUNDS",
        message: `${where}: node exceeds viewBox by ${bounds.x < 0 ? -bounds.x : bounds.x + bounds.w - scene.width}px`,
      });
    }
  }
}
```

### Migration

1. Create `src/reasoning/engine/validate/bounds.ts` with real implementation
2. Update `invariants.ts` to import and use real `checkInBounds`
3. Add unit tests for transform matrix bounds
4. Run 100-seed validation — should catch existing out-of-bounds renders

---

## TD-05: selectNext() — Pluggable Strategy Pattern

### Current State (`adaptive/index.ts`)

```typescript
// Hardcoded selection logic inline
function selectNext(profile: ReasoningAbility, generators: Generator[]): Generator {
  // Fixed algorithm: topic-weighted, difficulty-targeted, random tiebreak
  // Not configurable, not testable in isolation, not extensible
}
```

**Problem**: Adaptive selection algorithm is monolithic and hardcoded.

### Required Design

```typescript
// src/reasoning/engine/adaptive/selector.ts (NEW)

export interface SelectionContext {
  profile: ReasoningAbility;           // User's ability per topic
  availableGenerators: Generator[];    // All generators for exam
  examTag: string;                     // "SSC CGL", "RRB NTPC", etc.
  sessionHistory: ReasoningAttempt[];  // Last N attempts
  targetDifficulty?: number;           // Target b value
  sessionLength: number;               // Questions in this session
}

export interface SelectorStrategy {
  /** Unique strategy id */
  id: string;
  /** Human-readable name */
  name: string;
  /** Select next generator */
  select(ctx: SelectionContext): Generator;
  /** Optional: explain why this was chosen (for debugging/UI) */
  explain?(ctx: SelectionContext, chosen: Generator): string;
}

/** Registry for pluggable selectors */
const selectorRegistry = new Map<string, SelectorStrategy>();

export function registerSelector(s: SelectorStrategy): void { ... }
export function getSelector(id: string): SelectorStrategy { ... }
export function getDefaultSelector(): SelectorStrategy { ... }
```

### Built-in Strategies

```typescript
// 1. RaschEloSelector (DEFAULT) — Current behavior, now pluggable
export const raschEloSelector: SelectorStrategy = {
  id: "rasch-elo",
  name: "Rasch 1PL + Elo (Adaptive)",
  select(ctx) {
    // Topic-weighted by ability gap
    // Difficulty targeting via Elo-style update
    // Diversity penalty via history buffer
  },
};

// 2. FixedCurriculumSelector — For structured practice
export const fixedCurriculumSelector: SelectorStrategy = {
  id: "fixed-curriculum",
  name: "Fixed Curriculum (Topic Order)",
  select(ctx) {
    // Follows SSC_BLUEPRINT.md topic order
  },
};

// 3. WeaknessTargetingSelector — Aggressive remediation
export const weaknessTargetingSelector: SelectorStrategy = {
  id: "weakness-targeting",
  name: "Weakness Targeting (Remedial)",
  select(ctx) {
    // Picks lowest-theta topic with available generators
  },
};

// 4. BalancedCoverageSelector — Ensures topic spread
export const balancedCoverageSelector: SelectorStrategy = {
  id: "balanced-coverage",
  name: "Balanced Coverage",
  select(ctx) {
    // Maximizes topic entropy in session
  },
};

// 5. ExamSimulationSelector — Mimics real paper distribution
export const examSimulationSelector: SelectorStrategy = {
  id: "exam-simulation",
  name: "Exam Simulation (SSC Pattern)",
  select(ctx) {
    // Uses SSC_BLUEPRINT.md topic weights per exam
  },
};
```

### Migration

1. Create `selector.ts` with interface and registry
2. Extract current logic into `raschEloSelector`
3. Update `adaptive/index.ts` to use `getDefaultSelector().select(ctx)`
4. Add `selector` field to `GenContext` for generator-aware selection
5. Tests: Each selector has deterministic unit tests

---

## TD-06: RNG Fork Patterns — Standardization

### Current State (Inconsistent)

Scanning 59 generators reveals **4 fork patterns**:

| Pattern | Usage | Example |
|---------|-------|---------|
| **None** | 31 generators | No forking — single stream |
| `fork("options")` | 12 generators | Per-option sub-stream |
| `fork("stem")` | 8 generators | Stem vs options separation |
| `fork("distractors")` | 8 generators | Distractor generation |

**Problems**:
- No convention for fork labels
- Some generators fork inconsistently (different labels for same purpose)
- Hard to audit determinism
- No validation that forks don't collide

### Standardized Fork Labels

```typescript
// src/reasoning/engine/rng/fork-labels.ts (NEW)

/** Standard fork labels — use EXACTLY these strings */
export const FORK_LABELS = {
  /** Fork for generating the stem/question figure */
  STEM: "stem",
  /** Fork for generating correct answer */
  CORRECT: "correct",
  /** Fork for generating distractor options */
  DISTRACTORS: "distractors",
  /** Fork for generating a specific option by index */
  OPTION: (index: number) => `option-${index}`,
  /** Fork for diversity retry attempts */
  DIVERSITY_RETRY: (attempt: number) => `diversity-retry-${attempt}`,
  /** Fork for explanation generation */
  EXPLANATION: "explanation",
  /** Fork for accessibility description */
  A11Y: "a11y",
} as const;

export type ForkLabel = 
  | typeof FORK_LABELS.STEM
  | typeof FORK_LABELS.CORRECT
  | typeof FORK_LABELS.DISTRACTORS
  | `option-${number}`
  | `diversity-retry-${number}`
  | typeof FORK_LABELS.EXPLANATION
  | typeof FORK_LABELS.A11Y;
```

### Generator Template (Enforced via Linter)

```typescript
// Standard generator structure
export const myGenerator: Generator = {
  id: "topic.subtopic",
  // ...
  
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    
    // 1. Main parameters from primary stream
    const params = pickParameters(rng);
    
    // 2. Stem from forked stream
    const stemRng = rng.fork(FORK_LABELS.STEM);
    const stem = buildStem(stemRng, params);
    
    // 3. Correct answer from forked stream
    const correctRng = rng.fork(FORK_LABELS.CORRECT);
    const correctOption = buildCorrectOption(correctRng, params, stem);
    
    // 4. Distractors from forked stream
    const distractorRng = rng.fork(FORK_LABELS.DISTRACTORS);
    const distractors = buildDistractors(distractorRng, params, correctOption);
    
    // 5. Shuffle options using MAIN stream (deterministic order)
    const options = rng.shuffle([correctOption, ...distractors]);
    
    // 6. Explanation from forked stream
    const explRng = rng.fork(FORK_LABELS.EXPLANATION);
    const explanation = buildExplanation(explRng, params, correctOption);
    
    return { ... };
  },
};
```

### Validation Rule (Universal Validator)

```typescript
// In invariants.ts — new check
{
  id: "RNG_FORK_CONVENTION",
  check: (q, ctx) => {
    // Verify generator uses only standard fork labels
    // This is a static analysis check, not runtime
    return true; // Enforced via ESLint rule
  },
  message: "Generator uses non-standard RNG fork labels",
  severity: "warn",
}
```

### Migration

1. Create `fork-labels.ts` with constants
2. Create ESLint rule `require-standard-rng-forks` (optional, Phase 8)
3. Update all 59 generators to use standard labels (mechanical edit)
4. Add fork label audit to CI

---

## TD-07: Generator Contract Drift — Type Safety Enforcement

### Current State

`Generator` interface in `types.ts`:

```typescript
export interface Generator {
  id: string;
  topic: string;
  subtopic: string;
  examTags: string[];
  generate(ctx: GenContext): QuestionInstance;
  predictDifficulty(params: Record<string, unknown>): number;
  validate?(instance: QuestionInstance): ValidationIssue[];
}
```

**Problems**:
- `params` in `predictDifficulty` is `Record<string, unknown>` — no type safety
- `generate` returns `QuestionInstance` but generators often omit fields (structuralHash, logicSignature, diversityAttempt)
- No compile-time guarantee that `params` matches what `generate` produces
- `validate` is optional but should be required for new generators

### Solution: Generic Generator Contract

```typescript
// src/reasoning/engine/types.ts (MODIFIED)

// Each generator defines its own param type
export interface Generator<P extends Params = Params> {
  id: string;
  topic: string;
  subtopic: string;
  examTags: string[];
  
  /** Generate question from seeded context */
  generate(ctx: GenContext): QuestionInstance<P>;
  
  /** Predict difficulty from params (used by adaptive engine) */
  predictDifficulty(params: P): number;
  
  /** Validate generated instance (REQUIRED for new generators) */
  validate(instance: QuestionInstance<P>): ValidationIssue[];
  
  /** Diversity configuration (NEW — Phase 4) */
  diversityConfig?: DiversityConfig<P>;
}

// Param type per generator
export interface Params {
  // Base fields all generators have
  [key: string]: unknown;
}

// QuestionInstance now generic over params
export interface QuestionInstance<P extends Params = Params> {
  // ... existing fields ...
  
  // Strongly typed params
  params: P;
  
  // Diversity fields (Phase 4)
  structuralHash: string;
  logicSignature: string;
  diversityAttempt: number;
}

// Example: Number Series Generator
interface NumberSeriesParams extends Params {
  kind: "arith" | "geo" | "arith2" | "altadd" | "squares";
  d?: number;
  r?: number;
  dd?: number;
  d1?: number;
  d2?: number;
  off?: number;
  start?: number;
  length: number;
}

export const numberSeriesGenerator: Generator<NumberSeriesParams> = {
  id: "v.series.number",
  topic: "Number Series",
  subtopic: "Standard Patterns",
  examTags: ["SSC CGL", "SSC CHSL", ...],
  
  generate(ctx): QuestionInstance<NumberSeriesParams> {
    const { rng } = ctx;
    const kind = rng.pick(["arith", "geo", "arith2", "altadd", "squares"]);
    // ... generate with typed params
    const params: NumberSeriesParams = { kind, length: 7, ... };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params, // Fully typed!
      // ...
    };
  },
  
  predictDifficulty(params): number {
    // TypeScript knows params has kind, d, r, etc.
    switch (params.kind) {
      case "arith": return 0.2 + Math.abs(params.d ?? 0) * 0.05;
      case "geo": return 0.5 + (params.r ?? 2) * 0.1;
      // ...
    }
  },
  
  validate(instance): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    // TypeScript knows instance.params has kind, d, etc.
    if (instance.params.kind === "arith" && instance.params.d === 0) {
      issues.push({ code: "ZERO_DIFFERENCE", message: "Arithmetic series has d=0" });
    }
    return issues;
  },
  
  diversityConfig: {
    extractLogicSignature: (params) => `series:kind=${params.kind}:d=${params.d ?? params.r ?? params.dd ?? ""}`,
  },
};
```

### Migration Strategy

1. **Phase 4.3**: Add generic `Generator<P>` and `QuestionInstance<P>` types
2. **Phase 4.3**: Update `registry.ts` to accept generic generators
3. **Phase 5**: All 49 NEW generators use typed contracts from day one
4. **Phase 5**: Migrate 59 EXISTING generators one-by-one (mechanical, low risk)

### Lint Rule (Phase 8)

```typescript
// ESLint rule: require-typed-generator
// - Generator must declare <P> type parameter
// - params field must be P (not Record<string, unknown>)
// - validate() must be implemented for new generators
```

---

## Implementation Order (Phase 4.3)

| Step | Task | Files | Est. Days |
|------|------|-------|-----------|
| 1 | **checkInBounds** real implementation | `validate/bounds.ts`, `validate/invariants.ts` | 1 |
| 2 | **Selector Strategy** pattern + extract current | `adaptive/selector.ts`, `adaptive/index.ts` | 1 |
| 3 | **RNG Fork Labels** constants + audit generators | `rng/fork-labels.ts`, 59 generator files | 1 |
| 4 | **Generic Generator Contract** types | `types.ts`, `registry.ts` | 0.5 |
| 5 | **Tests** for bounds, selectors, fork conventions | `__tests__/` | 0.5 |
| 6 | **Integration** — 100-seed validation run | `generate.ts`, test runner | 0.5 |

**Total: ~4.5 days**

---

## Approval Criteria

- [ ] `checkInBounds` catches out-of-bounds renders in 100-seed run
- [ ] Selector strategy pattern works; `raschEloSelector` produces identical output to old code
- [ ] All 59 generators use standard fork labels (audit passes)
- [ ] Generic `Generator<P>` compiles; existing generators can opt-in incrementally
- [ ] No regression in 93 existing tests
- [ ] Validation latency < 5ms p99

---

**Next Step**: Review → Approve → Implement Phase 4.3, then proceed to Phase 4.4 (Generator Specifications)