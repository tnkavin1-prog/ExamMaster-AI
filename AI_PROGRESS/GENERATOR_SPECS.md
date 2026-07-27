# Generator Specification Templates — Phase 5 Implementation

**Status: DESIGN PHASE — For Review & Approval**
**Phase: 4.4 — Generator Specifications (49 New Generators)**
**Priority: CRITICAL (blocks Phase 5)**
**Date: 2026-07-23**

---

## Overview

Based on Phase 3 Coverage Audit (`QUESTION_COVERAGE_MATRIX.md`), **49 micro-subtypes** are missing or partially covered across 14 topics. Each specification below provides a complete, implementation-ready template for a new generator.

**Priority Distribution**:
- **Critical (11)**: SSC-exclusive topics, high-frequency patterns
- **High (18)**: Core reasoning topics with gaps
- **Medium (14)**: Important but lower frequency
- **Low (6)**: Niche/advanced topics

---

## Template Contract

Every new generator MUST implement this contract (enforced by validation pipeline):

```typescript
// src/reasoning/engine/generators/[topic]/[subtopic].ts

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

// ============================================================================
// TYPE DEFINITIONS (per-generator)
// ============================================================================

interface [Subtopic]Params {
  // All logic-determining parameters (NOT explanation/prompt)
  // These define the structural fingerprint
}

interface [Subtopic]Generator extends Generator {
  id: "[topic].[subtopic]";
  topic: "[Topic Name]";
  subtopic: "[Subtopic Name]";
  examTags: string[];
  
  generate(ctx: GenContext): QuestionInstance;
  predictDifficulty(params: [Subtopic]Params): number;
  validate(instance: QuestionInstance): ValidationIssue[];
  
  // REQUIRED: Diversity Engine integration
  diversityConfig: {
    extractLogicSignature: (params: [Subtopic]Params) => string;
    historySize?: number;      // default 200
    maxRetries?: number;       // default 10
    similarityThreshold?: number; // default 1.0
  };
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

export const [subtopic]Generator: [Subtopic]Generator = {
  id: "[topic].[subtopic]",
  topic: "[Topic Name]",
  subtopic: "[Subtopic Name]",
  examTags: EXAM_TAGS,
  
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    
    // 1. DETERMINISTIC PARAMETER GENERATION
    // All randomness via ctx.rng — NEVER Math.random()
    const params: [Subtopic]Params = {
      // Extract all logic parameters from rng
    };
    
    // 2. COMPUTE CORRECT ANSWER (provably correct)
    const answer = computeAnswer(params);
    
    // 3. GENERATE DISTRACTORS with documented misconceptions
    const distractors = generateDistractors(rng, params, answer);
    
    // 4. ASSEMBLE OPTIONS
    const { options, correctOptionId } = assembleOptions(rng, 
      { text: String(answer) }, // or { scene: Scene }
      distractors
    );
    
    // 5. BUILD EXPLANATION TRACE
    const trace: Step[] = buildTrace(params, answer);
    
    // 6. CONSTRUCT QUESTION INSTANCE
    const instance: QuestionInstance = {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: difficultyToLevel(this.predictDifficulty(params)),
      estimatedTimeSec: estimateTime(params),
      learningObjective: "[Specific, measurable objective]",
      prompt: buildPrompt(params),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: buildExplanation(trace),
      shortcut: buildShortcut(params),      // REQUIRED for HARD+
      alternativeMethod: buildAlternative(params),
      structuralHash: "", // Filled by pipeline
      a11yDescription: buildA11y(params),
    };
    
    return instance;
  },
  
  predictDifficulty(params: [Subtopic]Params): number {
    // Rasch 1PL b parameter estimate based on parameter complexity
    // Formula: b = base + Σ(complexityWeight * paramValue)
    // Must be in range [-3, 3]
    return calculateDifficulty(params);
  },
  
  validate(instance: QuestionInstance): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const params = instance.params as [Subtopic]Params;
    
    // Topic-specific logic validation
    // Distractor quality validation
    // SSC authenticity validation
    
    return issues;
  },
  
  diversityConfig: {
    extractLogicSignature: (params) => `[topic]:[subtopic]:key1=${params.key1}:key2=${params.key2}`,
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator([subtopic]Generator);
```

---

## CRITICAL PRIORITY (11 Generators)

### 1. Seating Arrangement — Linear Single Row (`v.seating.linear`)

**Coverage Gap**: Seating Arrangements → Linear → Single Row (MS-001)

```typescript
interface LinearSeatingParams {
  persons: string[];           // 6-8 persons (A, B, C, D, E, F...)
  constraints: Constraint[];   // "A sits 2nd left of B", "C at extreme right"
  questionType: "position" | "neighbour" | "between" | "extreme";
  target: string;              // Person or position queried
}

type Constraint =
  | { type: "relative"; anchor: string; target: string; offset: number; direction: "left" | "right" }
  | { type: "absolute"; person: string; position: number }  // 0-indexed
  | { type: "extreme"; person: string; side: "left" | "right" }
  | { type: "between"; middle: string; left: string; right: string }
  | { type: "adjacent"; a: string; b: string }
  | { type: "not_adjacent"; a: string; b: string };

// Algorithm:
// 1. Generate all permutations of persons (8! = 40320 max)
// 2. Filter by constraints (backtracking with constraint propagation)
// 3. Pick one valid arrangement as ground truth
// 4. Question: "Who sits at position X?" / "Where does A sit?" / "Who is between B and C?"

// Distractors: Other valid positions, off-by-one errors, mirrored positions
// Difficulty: persons=6→EASY, 7→MEDIUM, 8→HARD; constraints=3→EASY, 4→MEDIUM, 5→HARD
```

### 2. Seating Arrangement — Circular Single Row (`v.seating.circular`)

**Coverage Gap**: Seating Arrangements → Circular → Single Circle (MS-002)

```typescript
interface CircularSeatingParams {
  persons: string[];
  constraints: CircularConstraint[];
  questionType: "position" | "neighbour" | "opposite" | "between";
  target: string;
}

type CircularConstraint =
  | { type: "relative_cw"; anchor: string; target: string; offset: number }  // clockwise
  | { type: "relative_ccw"; anchor: string; target: string; offset: number } // counter-clockwise
  | { type: "opposite"; a: string; b: string }
  | { type: "adjacent"; a: string; b: string }
  | { type: "between_cw"; middle: string; left: string; right: string };

// Algorithm: Same as linear but circular indexing (mod N)
// Key SSC pattern: "A sits 3rd to the right of B" = (index_B + 3) % N
```

### 3. Seating Arrangement — Linear Double Row (`v.seating.double_row`)

**Coverage Gap**: Seating Arrangements → Linear → Double Row Facing (MS-003)

```typescript
interface DoubleRowParams {
  topRow: string[];    // 4-5 persons facing South
  bottomRow: string[]; // 4-5 persons facing North (face each other)
  constraints: DoubleRowConstraint[];
  questionType: "facing" | "position" | "neighbour" | "diagonal";
  target: string;
}

type DoubleRowConstraint =
  | { type: "facing"; top: string; bottom: string }        // A faces B
  | { type: "same_side_relative"; row: "top"|"bottom"; ... } // Linear constraint within row
  | { type: "diagonal"; top: string; bottom: string };     // A diagonal to B
```

### 4. Floor Puzzle — Simple (`v.puzzle.floor_simple`)

**Coverage Gap**: Floor Puzzles → Simple (MS-004)

```typescript
interface FloorPuzzleParams {
  floors: number;              // 4-8 floors
  persons: string[];           // Same count as floors
  constraints: FloorConstraint[];
  questionType: "floor_of" | "person_on" | "between_floors" | "adjacent";
  target: string;
}

type FloorConstraint =
  | { type: "exact"; person: string; floor: number }
  | { type: "relative"; person: string; refPerson: string; offset: number } // A is 2 floors above B
  | { type: "adjacent"; a: string; b: string }
  | { type: "not_adjacent"; a: string; b: string }
  | { type: "top_bottom"; person: string; position: "top" | "bottom" }
  | { type: "gap"; person: string; floorsAbove: number; floorsBelow: number };

// Algorithm: Constraint satisfaction on linear domain (1..N)
// SSC Classic: "P lives on an even floor. Q lives immediately above R..."
```

### 5. Floor Puzzle — With Flats (`v.puzzle.floor_flats`)

**Coverage Gap**: Floor Puzzles → With Flats (MS-005)

```typescript
interface FloorFlatsParams {
  floors: number;           // 3-5
  flatsPerFloor: 2 | 3;     // 2 or 3 flats per floor (A, B, C)
  persons: string[];
  constraints: FlatConstraint[];
}

type FlatConstraint =
  | { type: "exact"; person: string; floor: number; flat: string }
  | { type: "same_floor"; a: string; b: string }
  | { type: "adjacent_flat"; a: string; b: string } // Same floor, adjacent flats
  | { type: "above_below"; upper: string; lower: string } // Directly above/below
  | { type: "diagonal"; a: string; b: string };       // Different floor, different flat
```

### 6. Input-Output — Single Shift (`v.io.single_shift`)

**Coverage Gap**: Input-Output → Single Shift (MS-006)

```typescript
interface IOSingleShiftParams {
  input: string[];              // 5-7 words/numbers
  rule: ShiftRule;
  steps: number;                // 2-4 steps shown, ask for step N
  targetStep: number;
}

type ShiftRule =
  | { type: "word_position"; pattern: "left_to_right" | "right_to_left"; criteria: "alphabetical" | "length" | "vowels" | "consonants" }
  | { type: "number_position"; pattern: "left_to_right" | "right_to_left"; criteria: "ascending" | "descending" | "even_first" | "odd_first" | "prime_first" }
  | { type: "alternate"; wordSide: "left" | "right"; numberSide: "left" | "right" }
  | { type: "interchange"; positions: [number, number] }; // Swap positions

// SSC Pattern: "Step 1: largest number moves to leftmost. Step 2: smallest word moves to rightmost..."
```

### 7. Input-Output — Double Shift (`v.io.double_shift`)

**Coverage Gap**: Input-Output → Double Shift (MS-007)

```typescript
interface IODoubleShiftParams {
  input: string[];
  rule1: ShiftRule;  // Applied to words
  rule2: ShiftRule;  // Applied to numbers
  steps: number;
  targetStep: number;
}

// Both rules run in parallel each step
// Higher difficulty: rules interact (e.g., word movement affects number positions)
```

### 8. Data Sufficiency — Two Statement (`v.ds.two_stmt`)

**Coverage Gap**: Data Sufficiency → Two Statements (MS-008)

```typescript
interface DataSufficiencyParams {
  question: string;           // "What is the value of X?" / "Is A > B?"
  statements: [
    { text: string; sufficient: boolean; info: string }, // Statement I
    { text: string; sufficient: boolean; info: string }, // Statement II
  ];
  answer: "A" | "B" | "C" | "D" | "E"; // Standard DS options
  
  // A: I alone sufficient
  // B: II alone sufficient  
  // C: Both together sufficient
  // D: Each alone sufficient
  // E: Neither sufficient
}

type DSTopic = 
  | "arithmetic"  // averages, percentages, ratios
  | "algebra"     // equations, inequalities
  | "geometry"    // area, perimeter, angles
  | "number_props" // divisibility, primes, factors
  | "logic";      // ranking, ordering, sets

// Algorithm: Generate ground truth value, then create statements that 
// individually/combined do/don't determine it
```

### 9. Inequalities — Coded (`v.inequality.coded`)

**Coverage Gap**: Inequalities → Coded Inequalities (MS-009)

```typescript
interface CodedInequalityParams {
  symbols: Record<string, string>; // { "@": ">", "#": "<", "$": ">=", "%": "<=", "&": "=" }
  statements: string[];            // 3-4 coded statements: "A @ B", "B # C"
  conclusions: { text: string; follows: boolean }[]; // 2-3 conclusions
  
  // Decode symbols → build relation graph → check each conclusion
}

type ConclusionType = 
  | "direct"      // A > C (directly from chain)
  | "reverse"     // C < A (reverse of chain)
  | "equal"       // A = C
  | "either_or"   // A > C OR A = C (complementary)
  | "neither";    // Cannot determine
```

### 10. Decision Making — Eligibility (`v.decision.eligibility`)

**Coverage Gap**: Decision Making → Eligibility Criteria (MS-010)

```typescript
interface DecisionEligibilityParams {
  candidate: {
    age: number;
    qualification: string;
    experience: number;
    marks: number;
    category: "GEN" | "OBC" | "SC" | "ST";
    [key: string]: unknown;
  };
  criteria: EligibilityCriterion[];
  questionType: "eligible" | "refer" | "rejected" | "data_inadequate";
}

interface EligibilityCriterion {
  field: keyof Candidate;
  condition: "gte" | "lte" | "eq" | "gt" | "lt";
  value: number | string;
  relaxations?: { category: string; value: number | string }[];
}

// SSC Pattern: "For General: age 21-30, PG 60%. For OBC: age relax 3 years, marks relax 5%"
// Generate candidate meeting some but not all criteria
```

### 11. Decision Making — Course of Action (`v.decision.course_action`)

**Coverage Gap**: Decision Making → Course of Action (MS-011)

```typescript
interface CourseOfActionParams {
  statement: string;           // Problem statement
  actions: { text: string; follows: boolean; reason: string }[]; // 2-3 actions
  
  // Follows = true: Action logically follows from statement
  // Follows = false: Action doesn't follow (impractical, unrelated, extreme)
}

type ActionCategory = 
  | "immediate_relief"   // Follows: practical immediate step
  | "long_term_policy"   // Follows: addresses root cause
  | "investigation"      // Follows: fact-finding needed
  | "extreme"            // Doesn't follow: too harsh
  | "irrelevant"         // Doesn't follow: unrelated
  | "vague";             // Doesn't follow: not actionable
```

---

## HIGH PRIORITY (18 Generators)

### 12. Number Series — Prime Pattern (`v.series.prime`)

**Coverage Gap**: Series → Prime-based Patterns (MS-012)

```typescript
interface PrimeSeriesParams {
  kind: "primes" | "prime_gaps" | "prime_squares" | "prime_plus_k" | "semiprimes";
  start: number;
  count: 6-8;
  // Primes: 2,3,5,7,11,13...
  // Prime gaps: 1,2,2,4,2,4...
  // Semiprimes: 4,6,9,10,14,15...
}
```

### 13. Number Series — Fibonacci/Lucas (`v.series.fibonacci`)

**Coverage Gap**: Series → Fibonacci Variants (MS-013)

```typescript
interface FibonacciParams {
  kind: "fibonacci" | "lucas" | "fibonacci_squares" | "fibonacci_alternate" | "negafibonacci";
  start: [number, number]; // First two terms
  count: 6-8;
}
```

### 14. Coding-Decoding — Matrix Coding (`v.coding.matrix`)

**Coverage Gap**: Coding-Decoding → Matrix Coding (MS-014)

```typescript
interface MatrixCodingParams {
  matrix: string[][];        // 5x5 or 6x6 grid with letters
  word: string;              // Word to encode
  // Each letter → (row, col) pair
  // Variants: row-major, col-major, diagonal, spiral
}
```

### 15. Coding-Decoding — Substitution (`v.coding.substitution`)

**Coverage Gap**: Coding-Decoding → Substitution (MS-015)

```typescript
interface SubstitutionParams {
  mapping: Record<string, string>; // Letter → substitute (not shift)
  word: string;
  direction: "encode" | "decode";
}
```

### 16. Blood Relations — Puzzle Based (`v.blood.puzzle`)

**Coverage Gap**: Blood Relations → Puzzle Format (MS-016)

```typescript
interface BloodPuzzleParams {
  persons: string[];           // 5-7 people
  clues: string[];             // 4-6 clues like "A is father of B's sister"
  question: string;            // "How is A related to D?"
  // Build full family graph from clues
}
```

### 17. Direction Sense — Shadow Based (`v.direction.shadow`)

**Coverage Gap**: Direction Sense → Shadow Problems (MS-017)

```typescript
interface ShadowParams {
  time: "morning" | "evening" | "noon";
  person: string;
  facing: "N" | "S" | "E" | "W";
  // Shadow direction = opposite of sun
  // Morning: sun East → shadow West
  // Evening: sun West → shadow East
  questionType: "shadow_direction" | "facing_direction" | "turn_sequence";
}
```

### 18. Ranking — Position Interchange (`v.ranking.interchange`)

**Coverage Gap**: Ranking → Position Interchange (MS-018)

```typescript
interface RankInterchangeParams {
  total: number;
  personA: string;
  personB: string;
  posA: number;
  posB: number;
  // After interchange, find new position / total persons
}
```

### 19. Analogy — Number Based (`v.analogy.number`)

**Coverage Gap**: Analogy → Number Analogy (MS-019)

```typescript
interface NumberAnalogyParams {
  pair1: [number, number];     // 6 : 36
  pair2_first: number;         // 8 : ?
  relation: "square" | "cube" | "double" | "half" | "plus_k" | "times_k" | "factorial" | "sum_digits";
  // 6:36 :: 8:64 (square)
}
```

### 20. Analogy — Alphabet Based (`v.analogy.alphabet`)

**Coverage Gap**: Analogy → Alphabet Analogy (MS-020)

```typescript
interface AlphabetAnalogyParams {
  pair1: [string, string];     // "CAT" : "XZG"
  pair2_first: string;         // "DOG" : ?
  relation: "reverse" | "shift_k" | "opposite" | "vowel_consonant" | "position_sum";
}
```

### 21. Classification — Number Based (`v.classification.number`)

**Coverage Gap**: Classification → Odd Number Out (MS-021)

```typescript
interface NumberClassificationParams {
  numbers: number[];           // 4 numbers
  oddOneOut: number;
  property: "prime" | "square" | "cube" | "even" | "multiple_of" | "fibonacci" | "palindrome" | "sum_digits";
}
```

### 22. Classification — Word Based (`v.classification.word`)

**Coverage Gap**: Classification → Odd Word Out (MS-022)

```typescript
interface WordClassificationParams {
  words: string[];             // 4 words
  oddOneOut: string;
  category: string;            // "fruits" | "metals" | "planets" | "body_parts" | "instruments" | "countries"
}
```

### 23. Syllogism — Three Statement (`v.syllogism.three_stmt`)

**Coverage Gap**: Syllogism → Three Statements (MS-023)

```typescript
interface ThreeStmtParams {
  premises: string[];          // 3 statements
  conclusions: { text: string; follows: boolean }[]; // 2-3 conclusions
  // Finite model checking with 3 premises
}
```

### 24. Syllogism — Either Or (`v.syllogism.either_or`)

**Coverage Gap**: Syllogism → Either/Or (MS-024)

```typescript
interface EitherOrParams {
  premises: string[];          // 2-3 statements
  pair1: string;               // "Some A are B"
  pair2: string;               // "No A are B" (complementary)
  // Exactly one follows
}
```

### 25. Syllogism — Possibility (`v.syllogism.possibility`)

**Coverage Gap**: Syllogism → Possibility (MS-025)

```typescript
interface PossibilityParams {
  premises: string[];
  conclusions: { text: string; follows: boolean }[];
  // "Follows" = true in ALL models
  // "Possibility" = true in AT LEAST ONE model
}
```

### 26. Clock — Angle Based (`v.clock.angle`)

**Coverage Gap**: Clock → Angle Calculation (MS-026)

```typescript
interface ClockAngleParams {
  time: { hour: number; minute: number };
  questionType: "angle" | "time_from_angle" | "coincide" | "opposite" | "right_angle";
}
```

### 27. Calendar — Day Calculation (`v.calendar.day`)

**Coverage Gap**: Calendar → Day of Week (MS-027)

```typescript
interface CalendarDayParams {
  date: { day: number; month: number; year: number };
  reference?: { day: number; month: number; year: number; dayOfWeek: string };
  questionType: "day_of_week" | "date_from_day" | "leap_year" | "days_between";
}
```

### 28. Alphabet Test — Position Based (`v.alphabet.position`)

**Coverage Gap**: Alphabet Test → Position/Reverse (MS-028)

```typescript
interface AlphabetPositionParams {
  questionType: "nth_from_left" | "nth_from_right" | "reverse_nth" | "middle_letter" | "letters_between";
  params: Record<string, number>;
}
```

### 29. Missing Number — Matrix (`v.missing.matrix`)

**Coverage Gap**: Missing Number → Matrix/Grid (MS-029)

```typescript
interface MissingMatrixParams {
  grid: number[][];            // 3x3 or 4x4 with one ?
  pattern: "row_op" | "col_op" | "diagonal" | "spiral" | "border_sum" | "cross_multiply";
  // Row operation: each row follows same rule
}
```

### 30. Mathematical Operations — Symbol Substitution (`v.mathops.symbol_sub`)

**Coverage Gap**: Mathematical Operations → Symbol Substitution (MS-030)

```typescript
interface SymbolSubParams {
  expression: string;          // "10 @ 5 # 2" where @=+, #=×
  mapping: Record<string, string>; // { "@": "+", "#": "×", "$": "÷", "%": "-" }
  // BODMAS applies after substitution
}
```

---

## MEDIUM PRIORITY (14 Generators)

### 31. Non-Verbal — Paper Folding (`nv.paperfold.fold`)

**Coverage Gap**: Paper Folding → Basic Fold (MS-031)

```typescript
interface PaperFoldParams {
  folds: ("V" | "H" | "D1" | "D2")[]; // Vertical, Horizontal, Diagonal
  punchPosition: { x: number; y: number }; // On folded paper
  // Unfold → show pattern of holes
}
```

### 32. Non-Verbal — Paper Cutting (`nv.papercut.cut`)

**Coverage Gap**: Paper Cutting → Cut Pattern (MS-032)

```typescript
interface PaperCutParams {
  folds: ("V" | "H" | "D1" | "D2")[];
  cutShape: "triangle" | "circle" | "square" | "semicircle";
  cutPosition: { x: number; y: number };
}
```

### 33. Non-Verbal — Counting Triangles (`nv.count.triangles`)

**Coverage Gap**: Counting Figures → Triangles (MS-033)

```typescript
interface TriangleCountParams {
  type: "star" | "overlapping" | "grid" | "nested";
  complexity: 1 | 2 | 3; // Number of overlapping triangles
}
```

### 34. Non-Verbal — Counting Squares (`nv.count.squares`)

**Coverage Gap**: Counting Figures → Squares (MS-034)

```typescript
interface SquareCountParams {
  gridSize: 3 | 4 | 5; // NxN grid
  // Count all squares: 1x1, 2x2, ..., NxN
}
```

### 35. Non-Verbal — Embedded Figures (`nv.embedded.figure`)

**Coverage Gap**: Embedded Figures → Find Embedded (MS-035)

```typescript
interface EmbeddedParams {
  complexFigure: Scene;
  simpleFigures: Scene[]; // 4 options, 1 embedded
  // Simple figure must appear EXACTLY in complex (rotation/scale allowed)
}
```

### 36. Non-Verbal — Figure Completion (`nv.completion.figure`)

**Coverage Gap**: Figure Completion → Complete Pattern (MS-036)

```typescript
interface FigureCompletionParams {
  pattern: Scene[];        // 3-4 figures showing progression
  missingIndex: number;    // Position of ?
  rule: "rotation" | "addition" | "deletion" | "replacement" | "movement";
}
```

### 37. Non-Verbal — Figural Classification (`nv.figural.classification`)

**Coverage Gap**: Figural Classification → Odd Figure Out (MS-037)

```typescript
interface FiguralClassificationParams {
  figures: Scene[];        // 4 figures
  oddOneOut: number;       // Index
  property: "symmetry" | "sides" | "shading" | "orientation" | "open_closed" | "touching";
}
```

### 38. Non-Verbal — Cube & Dice (`nv.cube.dice`)

**Coverage Gap**: Cube & Dice → Standard Dice (MS-038)

```typescript
interface CubeDiceParams {
  type: "opposite" | "adjacent" | "unfolded" | "multiple_dice";
  views: Scene[];          // 2-3 views of same dice
  question: "opposite_of" | "adjacent_to" | "top_when_bottom" | "sum_of_faces";
}
```

### 39. Non-Verbal — Venn Diagram (`nv.venn.diagram`)

**Coverage Gap**: Venn Diagrams → Logical Venn (MS-039)

```typescript
interface VennParams {
  sets: string[];          // 2-3 sets
  relations: string[];     // "A ⊂ B", "A ∩ B = ∅", "A ∪ B = U"
  options: Scene[];        // 4 Venn diagrams
}
```

### 40. Non-Verbal — Figure Matrix 2x2 (`nv.matrix.2x2`)

**Coverage Gap**: Figure Matrix → 2×2 (MS-040)

```typescript
interface Matrix2x2Params {
  grid: Scene[][];         // 2x2 with one ?
  rule: "rotation" | "reflection" | "addition" | "deletion" | "superposition";
}
```

### 41. Non-Verbal — Figural Series (`nv.figural.series`)

**Coverage Gap**: Figural Series → Pattern Series (MS-041)

```typescript
interface FiguralSeriesParams {
  figures: Scene[];        // 4-5 figures
  rule: "rotation" | "movement" | "addition" | "deletion" | "inversion" | "shading_change";
  step: number;            // Degrees/units per step
}
```

### 42. Non-Verbal — Figural Analogy (`nv.figural.analogy`)

**Coverage Gap**: Figural Analogy → Figure Pair (MS-042)

```typescript
interface FiguralAnalogyParams {
  pair1: [Scene, Scene];   // A : B
  pair2_first: Scene;      // C : ?
  transform: "rotate90" | "rotate180" | "mirrorX" | "mirrorY" | "invert" | "add_element" | "remove_element";
}
```

### 43. Non-Verbal — Dot Situation (`nv.dots.situation`)

**Coverage Gap**: Dot Situation → Region Identification (MS-043)

```typescript
interface DotSituationParams {
  regions: Scene[];        // 3-4 overlapping shapes (circle, triangle, square)
  dotPosition: { x: number; y: number };
  // Which region(s) contain the dot?
}
```

### 44. Arithmetic — Time Work (`v.arithmetic.time_work`)

**Coverage Gap**: Arithmetic → Time & Work (MS-044)

```typescript
interface TimeWorkParams {
  type: "individual" | "combined" | "efficiency" | "pipe_cistern" | "wages";
  // A does work in 10 days, B in 15. Together? 
  // A is twice as efficient as B...
}
```

### 45. Arithmetic — Profit Loss (`v.arithmetic.profit_loss`)

**Coverage Gap**: Arithmetic → Profit & Loss (MS-045)

```typescript
interface ProfitLossParams {
  type: "basic" | "discount" | "marked_price" | "successive" | "faulty_weight" | "partnership";
  // CP=100, SP=120 → Profit%? 
  // Marked 20% above CP, discount 10% → Profit%?
}
```

---

## LOW PRIORITY (6 Generators)

### 46. Arithmetic — SI/CI (`v.arithmetic.si_ci`)

**Coverage Gap**: Arithmetic → Simple/Compound Interest (MS-046)

```typescript
interface SI_CIParams {
  type: "SI" | "CI" | "difference" | "installment" | "population";
  principal: number;
  rate: number;
  time: number;
  compounding?: "annual" | "half_yearly" | "quarterly";
}
```

### 47. Arithmetic — Speed Distance (`v.arithmetic.speed_dist`)

**Coverage Gap**: Arithmetic → Speed, Time, Distance (MS-047)

```typescript
interface SpeedDistParams {
  type: "basic" | "relative" | "train" | "boat_stream" | "race" | "circular_track";
}
```

### 48. Arithmetic — Mixture Alligation (`v.arithmetic.mixture`)

**Coverage Gap**: Arithmetic → Mixture & Alligation (MS-048)

```typescript
interface MixtureParams {
  type: "alligation" | "replacement" | "mixing_two" | "evaporation" | "ratio_change";
}
```

### 49. Arithmetic — Partnership (`v.arithmetic.partnership`)

**Coverage Gap**: Arithmetic → Partnership (MS-049)

```typescript
interface PartnershipParams {
  type: "simple" | "working_sleeping" | "time_weighted" | "profit_sharing_ratio";
  partners: { name: string; capital: number; time: number; working?: boolean }[];
}
```

---

## Implementation Standards

### File Organization
```
src/reasoning/engine/generators/
├── verbal/
│   ├── seating.ts           # v.seating.linear, .circular, .double_row
│   ├── puzzle.ts            # v.puzzle.floor_simple, .floor_flats
│   ├── io.ts                # v.io.single_shift, .double_shift
│   ├── ds.ts                # v.ds.two_stmt
│   ├── inequality.ts        # v.inequality.coded
│   ├── decision.ts          # v.decision.eligibility, .course_action
│   ├── series-prime.ts      # v.series.prime
│   ├── series-fibonacci.ts  # v.series.fibonacci
│   ├── coding-matrix.ts     # v.coding.matrix
│   ├── coding-substitution.ts
│   ├── blood-puzzle.ts      # v.blood.puzzle
│   ├── direction-shadow.ts  # v.direction.shadow
│   ├── ranking-interchange.ts
│   ├── analogy-number.ts
│   ├── analogy-alphabet.ts
│   ├── classification-number.ts
│   ├── classification-word.ts
│   ├── syllogism-three.ts
│   ├── syllogism-either.ts
│   ├── syllogism-possibility.ts
│   ├── clock-angle.ts
│   ├── calendar-day.ts
│   ├── alphabet-position.ts
│   ├── missing-matrix.ts
│   └── mathops-symbol.ts
├── non-verbal/
│   ├── paperfold.ts         # nv.paperfold.fold
│   ├── papercut.ts          # nv.papercut.cut
│   ├── count-triangles.ts
│   ├── count-squares.ts
│   ├── embedded.ts
│   ├── completion.ts
│   ├── figural-classification.ts
│   ├── cube-dice.ts
│   ├── venn.ts
│   ├── matrix2x2.ts
│   ├── figural-series.ts
│   ├── figural-analogy.ts
│   └── dots.ts
└── arithmetic/
    ├── time-work.ts
    ├── profit-loss.ts
    ├── si-ci.ts
    ├── speed-dist.ts
    ├── mixture.ts
    └── partnership.ts
```

### Required Exports per File
```typescript
// Each file exports ONE generator per subtype
export const linearSeatingGenerator: Generator = { ... };
export const circularSeatingGenerator: Generator = { ... };
export const doubleRowSeatingGenerator: Generator = { ... };
// etc.

// Barrel export in index.ts
export * from "./seating";
export * from "./puzzle";
// ...
```

### Validation Integration
Each generator MUST include:
1. `validate()` method with topic-specific checks
2. `diversityConfig.extractLogicSignature` for Diversity Engine
3. All distractors have `misconception` field
4. `shortcut` for difficulty ≥ HARD
5. `a11yDescription` > 30 chars

---

## Approval Criteria

- [ ] All 49 specifications reviewed and approved
- [ ] File organization matches existing generator patterns
- [ ] Each spec includes: params interface, algorithm, distractors, difficulty formula
- [ ] Diversity signature format consistent across all 49
- [ ] SSC exam tags verified for each topic
- [ ] No duplicate generator IDs

---

**Next Step**: Review → Approve → Begin Phase 5 Implementation (Critical Priority first)