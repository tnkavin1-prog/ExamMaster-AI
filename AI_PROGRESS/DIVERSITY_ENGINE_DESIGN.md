# Diversity Engine Design Document

**Status: DESIGN PHASE — For Review & Approval**
**Phase: 4 — Architecture Improvements**
**Priority: CRITICAL (blocks Phase 5)**
**Date: 2026-07-23**

---

## Problem Statement

**Phase 1 Finding**: 35.66% overall structural duplicate rate across 5,900 questions (100 seeds × 59 generators). Root cause: "Template reskinning" — logic skeletons repeat while surface text varies. 25+ generators have < 20% structural uniqueness.

**Requirement (MASTER_SPECIFICATION)**:
- Anti-duplicate engine targeting **<0.5% duplicate probability**
- Structural hashing (djb2) for duplicate detection on logic not pixels
- Every micro-subtype must generate unlimited questions with structural diversity

---

## Design Overview

The Diversity Engine enforces structural uniqueness at **generation time** by:
1. Computing a **structural fingerprint** for each generated question
2. Maintaining a **recent history buffer** of fingerprints per generator
3. **Rejecting & regenerating** if fingerprint is too similar to history
4. Using **RNG forking** to ensure deterministic retry behavior

---

## Core Concepts

### 1. Structural Fingerprint

A structural fingerprint captures the **logic skeleton** of a question, independent of surface values:

```typescript
interface StructuralFingerprint {
  // Generator identity
  generatorId: string;
  
  // Logic skeleton (parameter structure, not values)
  logicSignature: string;      // e.g., "arith:d=3" or "mirror:glyphs=3,axis=vertical"
  
  // Structural hash (djb2 of canonical representation)
  structuralHash: string;      // 32-bit hex
  
  // Difficulty parameter (for cross-difficulty diversity)
  difficultyBucket: number;    // b value rounded to 0.1
  
  // Timestamp for eviction
  generatedAt: number;
}
```

**Key Principle**: Two questions with the same `logicSignature` but different surface values (different numbers, different words) are **structural duplicates**.

### 2. Similarity Metric

```typescript
function fingerprintDistance(a: StructuralFingerprint, b: StructuralFingerprint): number {
  // Same generator, same logic signature = duplicate (distance = 0)
  if (a.generatorId === b.generatorId && a.logicSignature === b.logicSignature) {
    return 0;
  }
  // Different logic signatures = distinct
  return 1;
}
```

**Threshold**: Distance < 1.0 = duplicate (same logic skeleton)

### 3. History Buffer

Per-generator circular buffer of recent fingerprints:

```typescript
interface DiversityHistory {
  generatorId: string;
  buffer: StructuralFingerprint[];  // Max size: HISTORY_SIZE
  head: number;                      // Circular buffer index
}

const HISTORY_SIZE = 200;  // Covers ~200 recent generations per generator
const MAX_RETRIES = 10;    // Max regeneration attempts before accepting
```

---

## Integration Points

### A. Generation Pipeline (`generate.ts`)

Current pipeline: `Generate → Validate → Retry`

**Enhanced pipeline**:
```
Generate → Compute Fingerprint → Check Diversity → [Duplicate?] → Retry with forked RNG
                    ↓
              [Unique] → Validate → [Invalid?] → Retry with forked RNG
                    ↓
               [Valid] → Return QuestionInstance
```

### B. Generator Contract Update (`types.ts`)

Add to `GenContext`:
```typescript
interface GenContext {
  seed: string;
  rng: RNG;
  // NEW: Diversity context
  diversity: {
    history: DiversityHistory;
    attempt: number;        // Current retry attempt (0 = first try)
    maxRetries: number;     // MAX_RETRIES
  };
}
```

Add to `QuestionInstance`:
```typescript
interface QuestionInstance {
  // ... existing fields
  // NEW: Diversity metadata
  structuralHash: string;
  logicSignature: string;
  diversityAttempt: number;  // Which attempt produced this (0 = first)
}
```

### C. Registry Enhancement (`registry.ts`)

```typescript
interface Generator {
  // ... existing fields
  // NEW: Diversity configuration
  diversityConfig?: {
    historySize?: number;           // Default: 200
    maxRetries?: number;            // Default: 10
    similarityThreshold?: number;   // Default: 1.0 (exact logic match)
    // Generator-specific logic signature extractor
    extractLogicSignature: (params: Record<string, unknown>) => string;
  };
}
```

---

## Algorithm Details

### 1. Logic Signature Extraction

Each generator MUST implement `extractLogicSignature(params)`:

```typescript
// Example: Number Series
extractLogicSignature: (params) => {
  const { kind, d, r, dd, d1, d2, off } = params;
  if (kind === 'arith') return `arith:d=${d}`;
  if (kind === 'geo') return `geo:r=${r}`;
  if (kind === 'arith2') return `arith2:dd=${dd}`;
  if (kind === 'altadd') return `altadd:d1=${d1},d2=${d2}`;
  if (kind === 'squares') return `squares:off=${off}`;
  return 'unknown';
}

// Example: Mirror Images
extractLogicSignature: (params) => {
  const { glyphCount, axis } = params;
  return `mirror:glyphs=${glyphCount},axis=${axis}`;
}

// Example: Figure Matrix
extractLogicSignature: (params) => {
  const { step, dir, rowOffset } = params;
  return `matrix3x3:step=${step},dir=${dir},offset=${rowOffset}`;
}

// Example: Blood Relations
extractLogicSignature: (params) => {
  const { chainLength, hasCodedOps, isPhoto } = params;
  return `blood:len=${chainLength},coded=${hasCodedOps},photo=${isPhoto}`;
}
```

### 2. Diversity Check Function

```typescript
function checkDiversity(
  fingerprint: StructuralFingerprint,
  history: DiversityHistory
): { isDuplicate: boolean; similarTo?: StructuralFingerprint } {
  
  // Check against recent history
  for (let i = 0; i < history.buffer.length; i++) {
    const past = history.buffer[(history.head - i + history.buffer.length) % history.buffer.length];
    if (!past) continue;
    
    if (fingerprintDistance(fingerprint, past) < 1.0) {
      return { isDuplicate: true, similarTo: past };
    }
  }
  
  return { isDuplicate: false };
}
```

### 3. Regeneration with Forked RNG

```typescript
function generateWithDiversity(
  generator: Generator,
  baseCtx: GenContext
): QuestionInstance {
  
  let attempt = 0;
  const maxRetries = generator.diversityConfig?.maxRetries ?? MAX_RETRIES;
  const history = getOrCreateHistory(generator.id);
  
  while (attempt <= maxRetries) {
    // Fork RNG for this attempt (deterministic retry)
    const ctx: GenContext = {
      ...baseCtx,
      rng: baseCtx.rng.fork(`diversity-${attempt}`),
      diversity: {
        ...baseCtx.diversity,
        attempt,
        maxRetries,
      },
    };
    
    // Generate question
    const question = generator.generate(ctx);
    
    // Compute fingerprint
    const logicSig = generator.diversityConfig?.extractLogicSignature(question.params) ?? 'unknown';
    const structuralHash = structuralHash(question);
    
    const fingerprint: StructuralFingerprint = {
      generatorId: generator.id,
      logicSignature: logicSig,
      structuralHash,
      difficultyBucket: Math.round((question.difficulty ?? 0) * 10) / 10,
      generatedAt: Date.now(),
    };
    
    // Check diversity
    const diversityResult = checkDiversity(fingerprint, history);
    
    if (!diversityResult.isDuplicate) {
      // Add to history
      addToHistory(history, fingerprint);
      
      // Attach diversity metadata
      return {
        ...question,
        structuralHash,
        logicSignature: logicSig,
        diversityAttempt: attempt,
      };
    }
    
    // Duplicate — retry with forked RNG
    attempt++;
    logDiversityRetry(generator.id, baseCtx.seed, attempt, diversityResult.similarTo!);
  }
  
  // Max retries exceeded — accept anyway but log warning
  const question = generator.generate(baseCtx);
  logDiversityExhausted(generator.id, baseCtx.seed, maxRetries);
  return {
    ...question,
    structuralHash: structuralHash(question),
    logicSignature: generator.diversityConfig?.extractLogicSignature(question.params) ?? 'unknown',
    diversityAttempt: maxRetries,
  };
}
```

### 4. Structural Hash Computation

```typescript
// djb2 hash — same as used for duplicate detection
function structuralHash(question: QuestionInstance): string {
  // Canonical representation: only logic-determining fields
  const canonical = {
    g: question.generatorId,
    p: question.params,        // Raw params (not explanation/prompt)
    t: question.topic,
    s: question.subtopic,
    d: question.difficulty?.toFixed(2),
  };
  const str = JSON.stringify(canonical, Object.keys(canonical).sort());
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i); // hash * 33 + c
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
```

---

## Generator-Specific Logic Signatures

### Verbal Generators

| Generator | Logic Signature Format | Example |
|-----------|------------------------|---------|
| `v.series.number` | `series:kind={arith|geo|arith2|altadd|squares}:param=value` | `series:kind=arith:d=-4` |
| `v.coding.letter-shift` | `caesar:k=3:forward=true` | `caesar:k=2:forward=false` |
| `v.coding.number` | `numcode:k=2:c=1` | `numcode:k=1:c=0` |
| `v.coding.symbol` | `symbol:wordlen=5` | `symbol:wordlen=6` |
| `v.blood.direct` | `blood:direct:len=4` | `blood:direct:len=5` |
| `v.blood.coded` | `blood:coded:ops=4` | `blood:coded:ops=5` |
| `v.direction.path` | `dir:path:turns=4` | `dir:path:turns=5` |
| `v.ranking.linear` | `rank:linear:pos=12` | `rank:linear:pos=8` |
| `v.analogy.semantic` | `analogy:semantic:rel=tool:worker` | `analogy:semantic:rel=country:capital` |
| `v.classification.semantic` | `class:semantic:cat=fruits` | `class:semantic:cat=metals` |
| `v.syllogism.two_stmt` | `syllogism:2stmt:forms=AA` | `syllogism:2stmt:forms=AI` |

### Non-Verbal Generators

| Generator | Logic Signature Format | Example |
|-----------|------------------------|---------|
| `nv.mirror.letter` | `mirror:glyphs=2:axis=vertical` | `mirror:glyphs=3:axis=vertical` |
| `nv.water.letter` | `water:glyphs=1:axis=horizontal` | `water:glyphs=2:axis=horizontal` |
| `nv.matrix.3x3` | `matrix3x3:step=90:dir=1:offset=0` | `matrix3x3:step=45:dir=-1:offset=90` |
| `nv.count.triangles` | `triangles:fan:segments=3` | `triangles:fan:segments=4` |
| `nv.count.squares` | `squares:grid:n=3` | `squares:grid:n=4` |
| `nv.figural.series` | `fseries:step=90:dir=1:cells=4` | `fseries:step=45:dir=-1:cells=3` |
| `nv.figural.analogy` | `fanalogy:T=rot180` | `fanalogy:T=mirrorX` |
| `nv.dice.opposite` | `dice:opp:shown=4` | `dice:opp:shown=2` |
| `nv.paperfold.punch` | `paperfold:folds=V:punches=2` | `paperfold:folds=V+H:punches=1` |

---

## Testing & Verification

### Diversity Metrics Collection

```typescript
interface DiversityMetrics {
  generatorId: string;
  totalGenerated: number;
  uniqueLogicSignatures: number;
  duplicateRate: number;           // Structural duplicates / total
  maxRetriesUsed: number;
  avgRetriesPerQuestion: number;
  logicSignatureDistribution: Map<string, number>;
}
```

### Test Suite

```typescript
// src/reasoning/engine/diversity/diversity.test.ts

describe('Diversity Engine', () => {
  
  test('All 59 generators have extractLogicSignature implemented', () => {
    for (const gen of allGenerators()) {
      expect(gen.diversityConfig?.extractLogicSignature).toBeDefined();
      expect(typeof gen.diversityConfig!.extractLogicSignature).toBe('function');
    }
  });
  
  test('Number series: different d values produce different signatures', () => {
    const gen = getGenerator('v.series.number');
    const sig1 = gen.diversityConfig!.extractLogicSignature({ kind: 'arith', d: 3 });
    const sig2 = gen.diversityConfig!.extractLogicSignature({ kind: 'arith', d: 5 });
    expect(sig1).not.toBe(sig2);
  });
  
  test('Same logic signature = structural duplicate', () => {
    // Two questions with same rule but different start values
    const q1 = generateQuestion('seed1', 'v.series.number');
    const q2 = generateQuestion('seed2', 'v.series.number');
    
    // If both are arithmetic with d=3, they're structural duplicates
    if (q1.logicSignature === q2.logicSignature) {
      expect(fingerprintDistance(q1, q2)).toBe(0);
    }
  });
  
  test('1000-seed run: duplicate rate < 0.5%', () => {
    const gen = getGenerator('v.series.number');
    const signatures = new Set<string>();
    let duplicates = 0;
    
    for (let i = 0; i < 1000; i++) {
      const q = generateQuestion(`test-${i}`, 'v.series.number');
      if (signatures.has(q.logicSignature)) {
        duplicates++;
      }
      signatures.add(q.logicSignature);
    }
    
    const rate = duplicates / 1000;
    expect(rate).toBeLessThan(0.005); // < 0.5%
  });
  
  test('Deterministic regeneration: same seed + same attempt = same question', () => {
    const q1 = generateQuestion('seed123', 'v.series.number');
    const q2 = generateQuestion('seed123', 'v.series.number');
    expect(q1.structuralHash).toBe(q2.structuralHash);
    expect(q1.logicSignature).toBe(q2.logicSignature);
  });
  
  test('RNG forking produces different questions on retry', () => {
    // This is harder to test directly but verified via duplicate rate
    // The fork ensures attempt N+1 uses different random values
  });
});
```

### Target Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Overall structural duplicate rate | 35.66% | **< 0.5%** |
| Generators with < 20% uniqueness | 25+ | **0** |
| Unique logic signatures per 1000 seeds | ~300 | **> 995** |
| Max retries per question | N/A | **≤ 3 (avg < 0.1)** |

---

## Migration Plan

### Phase 4 Implementation Order

1. **Types & Interfaces** — Extend `GenContext`, `QuestionInstance`, `Generator`
2. **History Management** — `DiversityHistory` class with circular buffer
3. **Fingerprint Computation** — `structuralHash`, `logicSignature` extraction
4. **Diversity Check** — `checkDiversity`, `addToHistory`
5. **Pipeline Integration** — Update `generate.ts` with diversity loop
6. **Generator Updates** — Add `diversityConfig` with `extractLogicSignature` to all 59 generators
7. **Test Suite** — Diversity metrics, regression tests
8. **1000-Seed Validation Run** — All generators
9. **Metrics Dashboard** — Real-time diversity monitoring

### Generator Update Template

Each generator needs this addition:

```typescript
// In generator file, add to export:
diversityConfig: {
  extractLogicSignature: (params) => {
    // Generator-specific logic
    return `topic:subtype:param=${params.keyParam}`;
  },
  // Optional overrides:
  // historySize: 200,
  // maxRetries: 10,
  // similarityThreshold: 1.0,
},
```

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Logic signatures too coarse → false duplicates | Medium | High | Start fine-grained; merge only if needed |
| Logic signatures too fine → low duplicate detection | Low | Medium | Signature review per generator |
| Max retries exhausted → quality drop | Low | Medium | Log warnings; monitor retry distribution |
| Performance regression | Low | Low | O(1) history check; hash computation fast |
| Determinism broken by RNG fork | Low | Critical | Extensive seed replay tests |

---

## Approval Criteria

- [ ] All 59 generators have `diversityConfig.extractLogicSignature` implemented
- [ ] 1000-seed run: structural duplicate rate **< 0.5%** for every generator
- [ ] 0 generators with < 20% structural uniqueness
- [ ] Deterministic: same seed always produces same question (including diversity metadata)
- [ ] Average retries per question **< 0.1**
- [ ] Max retries **≤ 3** for any question
- [ ] Validation latency overhead **< 5ms** p99

---

**Next Step**: Review → Approve → Implement alongside Validation Pipeline in Phase 4