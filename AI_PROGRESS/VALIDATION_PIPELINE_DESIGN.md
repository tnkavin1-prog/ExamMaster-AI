# Validation Pipeline Enhancement Design

**Status: DESIGN PHASE — For Review & Approval**
**Phase: 4 — Architecture Improvements**
**Priority: HIGH (enables Phase 6)**
**Date: 2026-07-23**

---

## Problem Statement

**Phase 1 Finding**: Current validation only has 7 universal invariant checks (`invariants.ts`):
- `OPTION_COUNT` — exactly 4 options
- `NO_CORRECT` — at least one correct option
- `DUP_OPTION` — no duplicate options
- `ANSWER_IN_OPTIONS` — correct answer present in options
- `STEMS_PRESENT` — stem exists
- `EXPLANATION_PRESENT` — explanation exists
- `DIFFICULTY_IN_RANGE` — difficulty b ∈ [-3, 3]

**Missing**: Topic-specific validation logic, structural correctness verification, distractor quality checks, SSC authenticity verification.

**Requirement (MASTER_SPECIFICATION Part 6)**: Validation Engine with topic-specific rules, distractor engineering verification, and 13-step pipeline enforcement.

---

## Design Overview

A **two-tier validation architecture**:
1. **Universal Tier** — Enhanced existing 7 invariants + new cross-cutting checks
2. **Topic-Specific Tier** — Per-generator validators registered via registry

Validation runs in the generation pipeline: `Generate → Diversity Check → Universal Validate → Topic Validate → Retry / Accept`

---

## Tier 1: Universal Validators (Enhanced)

### New Universal Checks

```typescript
// src/reasoning/engine/validate/universal.ts

export const universalValidators: UniversalValidator[] = [
  // ... existing 7 ...
  
  // NEW: Structural hash integrity
  {
    id: 'STRUCTURAL_HASH_VALID',
    check: (q) => q.structuralHash && q.structuralHash.length === 8,
    message: 'Structural hash missing or invalid format'
  },
  
  // NEW: Logic signature present
  {
    id: 'LOGIC_SIGNATURE_PRESENT',
    check: (q) => q.logicSignature && q.logicSignature.length > 0,
    message: 'Logic signature missing — diversity tracking requires it'
  },
  
  // NEW: Difficulty calibration bounds
  {
    id: 'DIFFICULTY_CALIBRATED',
    check: (q) => q.difficulty >= -3 && q.difficulty <= 3,
    message: 'Difficulty outside calibrated range [-3, 3]'
  },
  
  // NEW: Option position balance (correct answer not always A/B/C/D)
  {
    id: 'OPTION_POSITION_BALANCED',
    check: (q, ctx) => {
      // Track per-generator; warn if any position > 35% or < 15% over 100 samples
      return true; // Statistical check done externally
    },
    message: 'Correct answer position distribution skewed'
  },
  
  // NEW: Explanation quality gates
  {
    id: 'EXPLANATION_QUALITY',
    check: (q) => {
      const exp = q.explanation || '';
      // Must contain reasoning, not just answer
      return exp.length > 50 && 
             !/^(the answer is|answer:|correct option)/i.test(exp.trim());
    },
    message: 'Explanation lacks step-by-step reasoning'
  },
  
  // NEW: Shortcut/alternative method presence
  {
    id: 'SHORTCUT_PRESENT',
    check: (q) => q.shortcut && q.shortcut.length > 20,
    message: 'Shortcut method missing or too brief'
  },
  
  // NEW: Accessibility description
  {
    id: 'A11Y_DESCRIPTION',
    check: (q) => q.a11yDescription && q.a11yDescription.length > 30,
    message: 'Accessibility description missing or insufficient'
  },
  
  // NEW: Deterministic regeneration (seed → identical question)
  {
    id: 'DETERMINISTIC_REGENERATION',
    check: (q, ctx) => {
      // Re-generate with same seed, compare structuralHash
      const regen = generateQuestion(ctx.seed, q.generatorId);
      return regen.structuralHash === q.structuralHash;
    },
    message: 'Question not deterministically reproducible from seed'
  },
];
```

### Universal Validator Interface

```typescript
interface UniversalValidator {
  id: string;
  check: (question: QuestionInstance, context?: GenContext) => boolean | Promise<boolean>;
  message: string;
  severity: 'error' | 'warn';
}
```

---

## Tier 2: Topic-Specific Validators

### Registration Pattern

```typescript
// src/reasoning/engine/validate/topic-validators.ts

interface TopicValidator {
  generatorIds: string[];  // Which generators this applies to
  validate: (question: QuestionInstance, context: GenContext) => ValidationResult;
}

const topicValidators: TopicValidator[] = [
  // Register each topic validator
  seriesValidators,
  codingValidators,
  bloodValidators,
  directionValidators,
  rankingValidators,
  analogyValidators,
  classificationValidators,
  syllogismValidators,
  statementValidators,
  clockValidators,
  calendarValidators,
  alphabetValidators,
  missingNumberValidators,
  mathOpsValidators,
  arithmeticValidators,
  mirrorValidators,
  waterValidators,
  paperfoldValidators,
  papercutValidators,
  countingValidators,
  embeddedValidators,
  completionValidators,
  figuralClassValidators,
  cubeDiceValidators,
  vennValidators,
  matrixValidators,
  figuralSeriesValidators,
  figuralAnalogyValidators,
  dotsValidators,
  // NEW: Seating validators
  seatingValidators,
  // NEW: Floor puzzle validators
  floorValidators,
  // NEW: Input-output validators
  inputOutputValidators,
  // NEW: Data sufficiency validators
  dataSufficiencyValidators,
  // NEW: Inequality validators
  inequalityValidators,
  // NEW: Decision making validators
  decisionValidators,
];
```

### Example: Series Topic Validator

```typescript
// src/reasoning/engine/validate/topics/series.ts

export const seriesValidators: TopicValidator = {
  generatorIds: [
    'v.series.number',
    'v.series.alpha',
    'v.series.alphanum',
    'v.series.wrong_term',
    'v.series.double',
    'v.series.diff_pattern',
  ],
  
  validate: (q, ctx): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    const params = q.params as SeriesParams;
    
    // 1. Rule consistency: terms must follow declared rule exactly
    if (params.rule && params.terms) {
      const expected = computeSeriesTerms(params.rule, params.terms.length + 1);
      const actual = [...params.terms, params.next];
      if (!arraysEqual(expected, actual)) {
        errors.push(`Series terms don't match declared rule: expected ${expected}, got ${actual}`);
      }
    }
    
    // 2. Wrong term validation: exactly one term breaks the pattern
    if (q.generatorId === 'v.series.wrong_term') {
      const violations = findRuleViolations(params.terms, params.rule);
      if (violations.length !== 1) {
        errors.push(`Wrong term series must have exactly 1 violation, found ${violations.length}`);
      }
      if (violations[0]?.index !== params.wrongIndex) {
        errors.push(`Declared wrong term index doesn't match actual violation`);
      }
    }
    
    // 3. Double series: two independent sub-series
    if (q.generatorId === 'v.series.double') {
      const { oddTerms, evenTerms } = splitDoubleSeries(params.terms);
      if (!validateSubSeries(oddTerms, params.ruleA) || !validateSubSeries(evenTerms, params.ruleB)) {
        errors.push('Double series sub-series do not follow independent rules');
      }
    }
    
    // 4. Distractor quality: each distractor must encode a real misconception
    const misconceptions = q.options
      .filter(o => o.id !== q.correctOptionId)
      .map(o => o.misconception)
      .filter(Boolean);
    
    const requiredMisconceptions = getRequiredMisconceptions(params.rule.kind);
    for (const req of requiredMisconceptions) {
      if (!misconceptions.some(m => m.includes(req))) {
        warnings.push(`Missing classic distractor: ${req}`);
      }
    }
    
    // 5. Difficulty matches complexity
    const expectedDifficulty = estimateSeriesDifficulty(params);
    if (Math.abs(q.difficulty - expectedDifficulty) > 0.5) {
      warnings.push(`Difficulty ${q.difficulty} mismatch: expected ~${expectedDifficulty}`);
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }
};
```

### Example: Syllogism Topic Validator

```typescript
// src/reasoning/engine/validate/topics/syllogism.ts

export const syllogismValidators: TopicValidator = {
  generatorIds: [
    'v.syllogism.two_stmt',
    'v.syllogism.three_stmt',
    'v.syllogism.either_or',
    'v.syllogism.possibility',
  ],
  
  validate: (q, ctx): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    const params = q.params as SyllogismParams;
    
    // 1. Finite-model checker consistency
    const conclusions = params.conclusions; // Array of { statement, follows: boolean }
    for (const conc of conclusions) {
      const modelResult = checkSyllogism(params.premises, conc.statement);
      if (modelResult !== conc.follows) {
        errors.push(`Conclusion "${conc.statement}" validity mismatch: model says ${modelResult}, labeled ${conc.follows}`);
      }
    }
    
    // 2. Either-Or: premises must be consistent with BOTH complementary conclusions
    if (q.generatorId === 'v.syllogism.either_or') {
      const [conc1, conc2] = conclusions;
      if (!areComplementary(conc1.statement, conc2.statement)) {
        errors.push('Either-Or pair must be complementary (Some A are B / No A are B)');
      }
      // Both must be possible under premises
      const models = getModels(params.premises);
      const possible1 = models.some(m => evaluate(conc1.statement, m));
      const possible2 = models.some(m => evaluate(conc2.statement, m));
      if (!possible1 || !possible2) {
        errors.push('Either-Or: both conclusions must be possible under premises');
      }
    }
    
    // 3. Possibility: conclusion must NOT be contradicted
    if (q.generatorId === 'v.syllogism.possibility') {
      const models = getModels(params.premises);
      for (const conc of conclusions) {
        if (conc.follows) {
          // "Follows" = true in ALL models
          const allTrue = models.every(m => evaluate(conc.statement, m));
          if (!allTrue) errors.push(`Possibility conclusion marked follows but not in all models`);
        } else {
          // "Doesn't follow" = false in AT LEAST ONE model
          const someFalse = models.some(m => !evaluate(conc.statement, m));
          if (!someFalse) errors.push(`Possibility conclusion marked doesn't follow but true in all models`);
        }
      }
    }
    
    // 4. Distractor quality: each wrong conclusion must be a classic fallacy
    const fallacies = conclusions.filter(c => !c.follows).map(c => c.fallacyType);
    const requiredFallacies = ['converse', 'some-all', 'existential', 'illicit-major'];
    for (const req of requiredFallacies) {
      if (!fallacies.includes(req)) {
        warnings.push(`Missing classic fallacy distractor: ${req}`);
      }
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }
};
```

### Example: Non-Verbal Mirror/Water Validator

```typescript
// src/reasoning/engine/validate/topics/mirror-water.ts

export const mirrorValidators: TopicValidator = {
  generatorIds: ['nv.mirror.letter', 'nv.mirror.figure', 'nv.mirror.clock', 'nv.mirror.word'],
  
  validate: (q, ctx): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    const params = q.params as MirrorParams;
    const stem = q.stem as Scene;
    const options = q.options.map(o => o.scene as Scene);
    
    // 1. Correct option IS the true mirror
    const correctOpt = options.find(o => o.label === q.correctOptionId);
    const expectedMirror = computeMirror(stem, params.axis);
    if (!scenesEqual(correctOpt, expectedMirror)) {
      errors.push('Correct option is not the true mirror image');
    }
    
    // 2. Distractors are exactly: water, rotate180, identity (or subset)
    const distractorTransforms = options
      .filter(o => o.id !== q.correctOptionId)
      .map(o => detectTransform(stem, o));
    
    const required = ['water', 'rotate180', 'identity'];
    for (const req of required) {
      if (!distractorTransforms.includes(req)) {
        warnings.push(`Missing classic distractor transform: ${req}`);
      }
    }
    
    // 3. All four options visually distinct (no collision)
    for (let i = 0; i < options.length; i++) {
      for (let j = i + 1; j < options.length; j++) {
        if (scenesEqual(options[i], options[j])) {
          errors.push(`Options ${options[i].id} and ${options[j].id} are visually identical`);
        }
      }
    }
    
    // 4. Asymmetric glyph guarantee (for letter/number generators)
    if (q.generatorId === 'nv.mirror.letter') {
      const glyphs = params.text.split('');
      for (const g of glyphs) {
        if (isSymmetric(g)) {
          errors.push(`Glyph "${g}" has symmetry — mirror/water/rotate180 may collide`);
        }
      }
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }
};
```

---

## Validation Pipeline Integration

### Updated Generate Pipeline (`generate.ts`)

```typescript
// src/reasoning/engine/generate.ts

export async function generateQuestion(
  seed: string,
  generatorId: string,
  options?: { difficultyBand?: [number, number] }
): Promise<QuestionInstance> {
  const generator = getGenerator(generatorId);
  const rng = createRNG(seed);
  
  const ctx: GenContext = {
    seed,
    rng,
    diversity: {
      history: getDiversityHistory(generatorId),
      attempt: 0,
      maxRetries: generator.diversityConfig?.maxRetries ?? 10,
    },
  };
  
  // Pipeline with validation
  let attempt = 0;
  const maxAttempts = 3; // Validation retries (separate from diversity retries)
  
  while (attempt < maxAttempts) {
    ctx.diversity.attempt = attempt;
    
    // 1. Generate with diversity
    let question = generateWithDiversity(generator, ctx);
    
    // 2. Universal validation
    const universalResult = await runUniversalValidators(question, ctx);
    if (!universalResult.valid) {
      attempt++;
      continue; // Retry with forked RNG
    }
    
    // 3. Topic-specific validation
    const topicResult = await runTopicValidators(question, ctx);
    if (!topicResult.valid) {
      attempt++;
      continue; // Retry with forked RNG
    }
    
    // 3b. Warnings don't fail but are logged
    if (topicResult.warnings.length > 0) {
      logWarnings(generatorId, seed, topicResult.warnings);
    }
    
    // 4. Success
    return question;
  }
  
  throw new Error(`Validation failed after ${maxAttempts} attempts for ${generatorId} seed ${seed}`);
}
```

---

## Validation Result Types

```typescript
// src/reasoning/engine/validate/types.ts

interface ValidationResult {
  valid: boolean;
  errors: string[];      // Hard failures — retry
  warnings: string[];    // Quality issues — log but accept
}

interface ValidationReport {
  generatorId: string;
  seed: string;
  universal: ValidationResult;
  topic: ValidationResult;
  timestamp: number;
  durationMs: number;
}
```

---

## SSC Authenticity Validators (New)

### Language & Phrasing Validator

```typescript
// src/reasoning/engine/validate/ssc-authenticity.ts

export const sscAuthenticityValidator: TopicValidator = {
  generatorIds: ['*'], // All generators
  
  validate: (q): ValidationResult => {
    const warnings: string[] = [];
    
    const sscPatterns = {
      // Required phrasing patterns
      required: [
        /Select the (related|correct|missing|odd)/i,
        /Which of the following/i,
        /Find the (odd one out|missing)/i,
        /In a certain code/i,
        /Pointing to a photograph/i,
      ],
      
      // Forbidden patterns (AI-sounding)
      forbidden: [
        /The answer is/i,
        /As we can see/i,
        /It is clear that/i,
        /Obviously/i,
        /Clearly/i,
        /The correct option is/i,
      ],
    };
    
    // Check prompt
    const prompt = q.prompt || '';
    for (const forbidden of sscPatterns.forbidden) {
      if (forbidden.test(prompt)) {
        warnings.push(`SSC Authenticity: Prompt contains forbidden phrase pattern: ${forbidden.source}`);
      }
    }
    
    // Check explanation
    const exp = q.explanation || '';
    for (const forbidden of sscPatterns.forbidden) {
      if (forbidden.test(exp)) {
        warnings.push(`SSC Authenticity: Explanation contains forbidden phrase: ${forbidden.source}`);
      }
    }
    
    // Check option style (no "All of the above", "None of the above")
    for (const opt of q.options) {
      if (/all of the above|none of the above/i.test(opt.text || '')) {
        warnings.push(`SSC Authenticity: Option contains "All/None of the above" — not SSC style`);
      }
    }
    
    return { valid: true, errors: [], warnings };
  }
};
```

---

## Distractor Engineering Validators

Each topic validator must verify distractor quality:

```typescript
// Common distractor quality checks (reusable)

function checkDistractorQuality(
  question: QuestionInstance,
  requiredMisconceptions: string[]
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  const distractors = question.options
    .filter(o => o.id !== question.correctOptionId)
    .map(o => o.misconception)
    .filter(Boolean);
  
  // Each required misconception must appear at least once
  for (const req of requiredMisconceptions) {
    if (!distractors.some(d => d.toLowerCase().includes(req.toLowerCase()))) {
      warnings.push(`Missing distractor for misconception: ${req}`);
    }
  }
  
  // No duplicate misconceptions
  const uniqueMisconceptions = new Set(distractors.map(d => d.toLowerCase()));
  if (uniqueMisconceptions.size !== distractors.length) {
    warnings.push('Duplicate misconception labels across distractors');
  }
  
  // Each distractor must have a misconception
  const missingMisconception = question.options
    .filter(o => o.id !== question.correctOptionId)
    .some(o => !o.misconception);
  if (missingMisconception) {
    errors.push('Distractor missing misconception label');
  }
  
  return { errors, warnings };
}
```

---

## Testing & Metrics

### Validation Test Suite

```typescript
// src/reasoning/engine/validate/validate.test.ts

describe('Validation Pipeline', () => {
  // Universal validators
  test('All 59 generators pass universal validators', () => {
    for (const gen of allGenerators()) {
      for (let seed = 0; seed < 100; seed++) {
        const q = generateQuestion(String(seed), gen.id);
        const result = runUniversalValidators(q);
        expect(result.valid).toBe(true);
      }
    }
  });
  
  // Topic validators
  test('Series validators catch rule violations', () => {
    // Create question with wrong rule
    const badQ = createBadSeriesQuestion();
    const result = seriesValidators.validate(badQ, ctx);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Series terms don\'t match declared rule');
  });
  
  test('Syllogism validators catch model mismatches', () => {
    const badQ = createBadSyllogismQuestion();
    const result = syllogismValidators.validate(badQ, ctx);
    expect(result.valid).toBe(false);
  });
  
  // SSC authenticity
  test('No AI-sounding phrases in generated questions', () => {
    for (const gen of allGenerators()) {
      for (let seed = 0; seed < 50; seed++) {
        const q = generateQuestion(String(seed), gen.id);
        const result = sscAuthenticityValidator.validate(q);
        expect(result.warnings.filter(w => w.includes('SSC Authenticity'))).toHaveLength(0);
      }
    }
  });
  
  // Distractor quality
  test('All distractors have misconception labels', () => {
    for (const gen of allGenerators()) {
      for (let seed = 0; seed < 100; seed++) {
        const q = generateQuestion(String(seed), gen.id);
        const distractors = q.options.filter(o => o.id !== q.correctOptionId);
        for (const d of distractors) {
          expect(d.misconception).toBeTruthy();
          expect(d.misconception.length).toBeGreaterThan(10);
        }
      }
    }
  });
});
```

### Metrics Collection

```typescript
interface ValidationMetrics {
  generatorId: string;
  totalValidated: number;
  universalPassRate: number;
  topicPassRate: number;
  avgWarningsPerQuestion: number;
  commonWarnings: Map<string, number>;
  validationLatencyMs: number;
}
```

---

## Migration Plan

### Phase 4 Implementation Order

1. **Types & Interfaces** — Add `ValidationResult`, extend `GenContext`, `QuestionInstance`
2. **Universal Validators** — Enhance `invariants.ts` with new checks
3. **Validator Registry** — New `topic-validators.ts` with registration system
4. **Topic Validators (Batch 1)** — Series, Coding, Blood, Direction, Ranking
5. **Topic Validators (Batch 2)** — Analogy, Classification, Syllogism, Statement
6. **Topic Validators (Batch 3)** — Clock, Calendar, Alphabet, Missing Number
7. **Topic Validators (Batch 4)** — Math Ops, Arithmetic, Mirror, Water
8. **Topic Validators (Batch 5)** — Paperfold, Counting, Embedded, Cube, Venn, Matrix, etc.
9. **SSC Authenticity** — Cross-cutting validator
10. **Pipeline Integration** — Update `generate.ts`
11. **Test Suite** — Full validation test coverage
12. **1000-seed Validation Run** — All generators

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Topic validators too strict → high retry rate | Medium | High | Start with warnings only; promote to errors after tuning |
| Validator logic bugs → false negatives | Medium | High | Extensive test cases per validator; property-based testing |
| Performance regression | Low | Medium | Async validation; cache model checker results |
| Missing validators for new generators | High | Medium | Template generator spec includes validator stub |

---

## Approval Criteria

- [ ] All 59 existing generators have topic validators registered
- [ ] 1000-seed run: 100% universal pass, >95% topic pass (warnings ok)
- [ ] Distractor quality: 100% have misconception labels, >80% cover required misconceptions
- [ ] SSC authenticity: 0 forbidden phrases in 10,000 questions
- [ ] Deterministic regeneration: 100% seed reproducibility
- [ ] Validation latency < 10ms p99 per question

---

**Next Step**: Review → Approve → Implement alongside Diversity Engine in Phase 4