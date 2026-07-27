# Performance Baseline Establishment

**Status: DESIGN PHASE — For Review & Approval**
**Phase: 4.5 — Architecture Improvements**
**Priority: HIGH (enables Phase 8 optimization)**
**Date: 2026-07-23**

---

## Objective

Establish comprehensive performance baselines for the ExamMaster AI reasoning engine **before** Phase 5 generator implementation. This enables:
- Regression detection during Phase 5 (49 new generators)
- Targeted optimization in Phase 8
- SLA definition for production deployment

---

## Baseline Categories

### 1. Generation Latency (Client + Server)

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| **Single question generation** (cold) | ≤ 50ms p99 | `generateQuestion()` wall time |
| **Single question generation** (warm) | ≤ 10ms p99 | Repeat same generator |
| **10-question quiz generation** | ≤ 200ms p99 | `generateTestSet()` |
| **Adaptive next-question selection** | ≤ 5ms p99 | `selectNext()` |
| **Server-grade (regen + validate)** | ≤ 100ms p99 | `regenerate()` + tier 1/2 validation |

### 2. Validation Latency

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| **Tier 1 (Universal)** | ≤ 2ms p99 | `validateInstance()` |
| **Tier 2 (Topic-specific)** | ≤ 20ms p99 | All topic validators |
| **Full pipeline (gen + validate)** | ≤ 80ms p99 | End-to-end |

### 3. Memory & Bundle Size

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| **Engine bundle (gzipped)** | ≤ 150 KB | `next build` + gzip |
| **Generator registry** | ≤ 50 KB | Individual imports |
| **Runtime memory (per session)** | ≤ 10 MB | Chrome DevTools heap |
| **Diversity history (59 × 200)** | ≤ 500 KB | In-memory buffers |

### 4. Correctness & Quality Baselines

| Metric | Current | Target | Measurement |
|--------|---------|--------|-------------|
| **Structural duplicate rate** | 35.66% | **< 0.5%** | 1000 seeds × 59 gens |
| **Validation pass rate** | ~99% | **100%** | Tier 1 + Tier 2 |
| **SSC Authenticity score** | N/A | **≥ 0.95** | Validator metric |
| **Distractor Quality score** | N/A | **≥ 0.90** | Validator metric |
| **Explanation Quality score** | N/A | **≥ 0.90** | Validator metric |
| **Deterministic regeneration** | 100% | **100%** | Seed replay test |

### 5. Adaptive Engine Baselines

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Ability estimation RMSE** | ≤ 0.3 logits | Simulation: 500 users × 50 q |
| **Question targeting accuracy** | ±0.5 logits | Post-hoc θ vs item b |
| **Topic coverage per session** | ≥ 80% of exam topics | 20-question session |
| **Session length (adaptive)** | 15-25 questions | Until SE(θ) < 0.3 |

---

## Measurement Infrastructure

### 1. Benchmark Suite (`src/reasoning/engine/bench/`)

```typescript
// bench/generation.ts
export async function benchmarkGeneration() {
  const generators = allGenerators();
  const results: BenchResult[] = [];
  
  for (const gen of generators) {
    // Cold start (first run)
    const coldStart = await timeIt(() => generateQuestion(gen.id, 0));
    
    // Warm runs (100 iterations)
    const warmTimes: number[] = [];
    for (let i = 0; i < 100; i++) {
      const t = await timeIt(() => generateQuestion(gen.id, i + 1));
      warmTimes.push(t);
    }
    
    results.push({
      generatorId: gen.id,
      coldStartMs: coldStart,
      warmP50: percentile(warmTimes, 50),
      warmP95: percentile(warmTimes, 95),
      warmP99: percentile(warmTimes, 99),
      warmAvg: mean(warmTimes),
    });
  }
  
  return results;
}
```

```typescript
// bench/validation.ts
export async function benchmarkValidation() {
  const generators = allGenerators();
  const results: ValidationBench[] = [];
  
  for (const gen of generators) {
    for (let seed = 0; seed < 100; seed++) {
      const q = generateQuestion(gen.id, seed);
      
      // Tier 1
      const t1Start = performance.now();
      const tier1 = validateInstance(q);
      const t1Ms = performance.now() - t1Start;
      
      // Tier 2
      const t2Start = performance.now();
      const tier2 = await validateWithTier2(q);
      const t2Ms = performance.now() - t2Start;
      
      results.push({ generatorId: gen.id, seed, t1Ms, t2Ms, passed: tier2.passed });
    }
  }
  return results;
}
```

```typescript
// bench/diversity.ts
export async function benchmarkDiversity() {
  const generators = allGenerators();
  const results: DiversityBench[] = [];
  
  for (const gen of generators) {
    const signatures = new Set<string>();
    let duplicates = 0;
    
    for (let seed = 0; seed < 1000; seed++) {
      const q = generateQuestion(gen.id, seed, { diversity: { enabled: true } });
      const sig = q.logicSignature;
      
      if (signatures.has(sig)) duplicates++;
      signatures.add(sig);
    }
    
    results.push({
      generatorId: gen.id,
      uniqueSignatures: signatures.size,
      duplicateRate: duplicates / 1000,
      targetMet: duplicates / 1000 < 0.005,
    });
  }
  return results;
}
```

### 2. Automated CI Integration

```yaml
# .github/workflows/performance-baseline.yml
name: Performance Baseline
on:
  push:
    branches: [main]
  schedule:
    - cron: '0 2 * * 0'  # Weekly

jobs:
  benchmark:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: npm ci
      - run: npm run build
      - run: npm run bench:generation > bench-results/generation.json
      - run: npm run bench:validation > bench-results/validation.json
      - run: npm run bench:diversity > bench-results/diversity.json
      - run: npm run bench:adaptive > bench-results/adaptive.json
      
      # Compare against baseline
      - run: npm run bench:compare
      
      # Upload artifacts
      - uses: actions/upload-artifact@v4
        with:
          name: bench-results
          path: bench-results/
```

### 3. Baseline Comparison Script

```typescript
// scripts/compare-baselines.ts
import { readFileSync } from 'fs';

const BASELINE = JSON.parse(readFileSync('bench-baselines/main.json', 'utf-8'));
const CURRENT = JSON.parse(readFileSync('bench-results/latest.json', 'utf-8'));

function compare(baseline: any, current: any, metric: string, threshold = 1.1) {
  const ratio = current[metric] / baseline[metric];
  const status = ratio > threshold ? '❌ REGRESSION' : ratio < 1/threshold ? '✅ IMPROVED' : '➡️ STABLE';
  console.log(`${metric}: ${baseline[metric]} → ${current[metric]} (${ratio.toFixed(2)}x) ${status}`);
  return ratio <= threshold;
}

// Check all metrics
const checks = [
  compare(BASELINE.generation, CURRENT.generation, 'warmP99'),
  compare(BASELINE.validation, CURRENT.validation, 'tier2P99'),
  compare(BASELINE.diversity, CURRENT.diversity, 'duplicateRate', 1.0), // Must not increase
  compare(BASELINE.bundle, CURRENT.bundle, 'gzippedKB', 1.1),
];

process.exit(checks.every(c => c) ? 0 : 1);
```

---

## Baseline Capture Protocol

### When to Capture
1. **Pre-Phase 5**: After Phase 4 implementation, before any new generators
2. **Post-Phase 5**: After all 49 generators added
3. **Pre-Phase 8**: Before optimization work
4. **Monthly**: Automated CI scheduled runs

### Capture Procedure
```bash
# 1. Clean build
npm run clean && npm run build

# 2. Run full benchmark suite (takes ~5 min)
npm run bench:all -- --seeds=1000 --output=bench-baselines/phase4-complete.json

# 3. Verify all targets met
npm run bench:verify --bench-baselines/phase4-complete.json

# 4. Commit baseline
git add bench-baselines/phase4-complete.json
git commit -m "perf: Phase 4 complete baseline capture"
```

### Baseline Artifacts
```
bench-baselines/
├── phase4-complete.json       # Full benchmark results
├── generation-main.json       # Generation latency per generator
├── validation-main.json       # Validation latency per tier
├── diversity-main.json        # Duplicate rates per generator
├── adaptive-main.json         # Adaptive engine metrics
├── bundle-main.json           # Bundle size analysis
└── correctness-main.json      # Quality scores
```

---

## Current Known Performance Characteristics (Pre-Baseline)

From code analysis (not measured):

| Component | Estimate | Notes |
|-----------|----------|-------|
| `Rng.next()` | ~50ns | xoshiro128** is fast |
| `generateQuestion()` (simple) | ~1-5ms | Number series, coding |
| `generateQuestion()` (complex) | ~10-30ms | Non-verbal with scenes |
| `structuralHash()` | ~0.1ms | djb2 on JSON |
| `validateInstance()` | ~1-2ms | 7 universal checks |
| SVG rendering (client) | ~5-20ms | Depends on complexity |
| `selectNext()` (adaptive) | ~1-3ms | Current monolithic |

### Bundle Size Estimate
```
reasoning/engine/          ~80 KB gzipped
  rng/                     ~5 KB
  core/                    ~10 KB
  scene/                   ~15 KB
  validate/                ~10 KB
  adaptive/                ~10 KB
  generators/ (59)         ~30 KB
```

---

## Regression Thresholds

| Metric | Warning Threshold | Fail Threshold |
|--------|-------------------|----------------|
| Generation P99 | +25% | +50% |
| Validation P99 | +30% | +60% |
| Bundle size | +15% | +30% |
| Duplicate rate | Any increase | > 1% |
| Quality scores | Any decrease | < target |
| Memory | +20% | +50% |

---

## Phase 5 Impact Projections

| Addition | Estimated Impact |
|----------|-----------------|
| 49 new generators | +15-25 KB gzipped |
| Diversity Engine | +5 KB, +1-2ms gen |
| Validation Tier 2 | +10 KB, +10-20ms validate |
| Topic validators | +5 KB each (lazy-loaded) |

**Total projected**: ~120-140 KB gzipped (within 150 KB target)

---

## Approval Criteria

- [ ] Benchmark suite implemented and runnable
- [ ] CI workflow configured for automated runs
- [ ] Baseline captured for all 5 categories
- [ ] All targets met or documented with mitigation plan
- [ ] Regression detection working (PR fails on regression)
- [ ] Dashboard shows historical trends

---

## Next Steps

1. **Implement benchmark suite** (2 days)
2. **Capture Phase 4 baseline** (1 day)
3. **Configure CI** (0.5 days)
4. **Document baseline values** in this file
5. **Proceed to Phase 5** (generator implementation)

---

**Next Step**: Review → Approve → Implement Benchmarks → Capture Baseline → Phase 5