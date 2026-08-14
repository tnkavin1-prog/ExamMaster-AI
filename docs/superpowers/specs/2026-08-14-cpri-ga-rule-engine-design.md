# CPRI GA Rule-Based Quiz Generation Engine — Design

Date: 2026-08-14
Status: Approved (in-chat, 2026-08-14)
Path: architectural (new pure-TS subsystem + seeder + route)

## Goal

A 100% offline, deterministic, zero-dependency TypeScript engine that converts raw
study notes / PIB releases / power-sector prose (and the structured `KpSeed` corpus in
`prisma/cpri-data/`) into CPRI/PSU exam-grade General Awareness MCQs across 5 archetypes.
No LLM, no API, no network calls. Same input + same seed = byte-identical output.

## Architecture

```
src/lib/cpri-ga-engine/
  index.ts          public API: CpriGaRuleEngine, generateCpriGa(), type re-exports
  types.ts          CpriGaQuestion, CpriGaEngineOutput, Archetype, Topic
  dictionaries.ts   CPRI_GA_DICTIONARIES (ministry/state clusters, units, mutation maps)
  rng.ts            seeded PRNG (mulberry32) + seeded Fisher-Yates
  tokenizer.ts      sentence splitting + normalization (30-280 chars)
  archetypes.ts     5 archetype detectors (pure fns) + universal fallback
  distractors.ts    ministry cluster picks, value/year/unit mutations, polarity flips, anti-double-negative
  normalize.ts      option symmetry check, trim, seeded shuffle, A/B/C/D uniform spread
  validate.ts       post-gen invariants: 4 distinct options, correct present, no dup stems
  kpToProse.ts      KpSeed -> prose paragraph (+ examTrap as trapHint)
  mapToDb.ts        CpriGaQuestion -> Prisma CPRIQuestion create payload
```

Data flow: `input (string | KpSeed)` → `kpToProse` (if KpSeed) → `tokenizer`
→ per-sentence archetype dispatch (1→2→3→4→5, else fallback) → `distractors`
→ `normalize` (length symmetry, seeded shuffle) → `validate` → `CpriGaQuestion[]`.

## Core contract

- `generateCpriGa(input: string | KpSeed, opts?: { seed?: number; maxPerInput?: number; trapHint?: string }): CpriGaEngineOutput`
- `seed` default 42; drives every random decision (distractor picks, shuffle).
- `maxPerInput` default 5; caps questions generated from one input (prevents corpus flooding).
- `trapHint`: optional falsified-statement hint (from `kp.examTrap`) fed to Archetype 5 / 3
  as a candidate incorrect option.
- Pure module: no Prisma import inside `src/lib/cpri-ga-engine/` (DB lives in mapToDb caller + seeder).

## The 5 archetypes

| # | Archetype | questionType (DB) | Trigger (summary) | Topic mapping |
|---|---|---|---|---|
| 1 | MINISTRY_GOVERNANCE | MCQ | `functions under / under the aegis of / statutory·autonomous·constitutional body under / was established by / operates under the administrative control of` + Ministry/NITI/Department | Power Sector & Grid Governance |
| 2 | METRIC_TARGET | MCQ | `aims to / targets / mandates / achieve / installed capacity of / budget of / outlay of` + number + unit (`GW MW kW kV MVA crore lakh crore percent % TWh`) + optional year | keyword → Energy Schemes & Policies / Power Sector & Grid Governance / General Economy & Polity |
| 3 | MULTI_STATEMENT_SCHEME | STATEMENT_BASED | sentence names a known scheme/act/mission (RDSS, PM-KUSUM, Electricity Act, Green Hydrogen Mission, IS/IEC Standards, …) | Energy Schemes & Policies |
| 4 | GEOGRAPHIC_ASSET | MCQ | asset phrase (`Solar Park, Super Thermal Power Station, Hydroelectric Project, Nuclear Power Station, Ramsar Site, National Park, Transmission Corridor, …`) + `is located in / situated at / developed in / commissioned in / established at` + State | Indian Geography & Energy Assets |
| 5 | NEGATIVE_CONSTRAINT | MCQ | constraint words: `except, unless, does not apply to, exempts, mandatory for, maximum permissible, prohibits, excluding` | Engineering Standards & Grid Codes (IS/IEC/grid words) else Power Sector & Grid Governance |

Universal fallback: year-bearing fact sentences (`X was established in 1960`) produce a
year-mutation MCQ ("in which year?"); sentences with no exploitable structure are dropped.

## Distractor strategies

- **A1 ministries**: pick 3 from the same `ministryClusters` group as the correct ministry (exclude correct).
- **A2 metrics**: D1 value × 0.5 / × 1.5; D2 year + 5 / − 2; D3 unit swap (GW↔MW, crore↔lakh crore, %↔bps — skip pair if unit not mappable, then use ×2 value instead). Options rendered as `"<value> <unit> by <year>"` so all three mutations compete in one option set.
- **A3 statements**: Statement 1 = factual clause from source; Statement 2 = algorithmic mutation (funding-pattern swap, eligibility reversal, deadline shift, scope distortion with extreme qualifiers). Options fixed: `1 only / 2 only / Both 1 and 2 / Neither 1 nor 2`. Answer always "1 only" (statement 2 is engineered false).
- **A4 geography**: 3 states from the correct state's cluster (or adjacent cluster); fallback to any 3 distinct states.
- **A5 negative**: 3 true facts from the prose unit (sentence clauses / relatedFacts / trapHint) + 1 polarity-flipped falsehood (`mandatory → voluntary`, `applicable to all → exempts renewable`, `maximum X → minimum X`). Anti-double-negative check rejects options with 2+ negation markers.

## Output schema (engine)

```ts
interface CpriGaQuestion {
  id: number;
  archetype: Archetype;            // 5-union
  topic: CpriGaTopic;              // 5-union
  difficulty: 'CPRI_Standard';
  question: string;
  options: { A: string; B: string; C: string; D: string };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  sourceSentence: string;
  explanation: string;
}
interface CpriGaEngineOutput {
  totalGenerated: number;
  archetypeBreakdown: Record<string, number>;
  questions: CpriGaQuestion[];
}
```

## DB mapping (no migration)

`mapToDbCpriQuestion(q, knowledgePointId?)` →

| Engine field | DB field |
|---|---|
| options A–D | `options: string[]` (A=0 … D=3) |
| correctAnswer | `correctOptionIndex` |
| question | `text` |
| explanation | `explanation` |
| archetype (A1/A2/A4/A5) | `questionType: "MCQ"` |
| archetype A3 | `questionType: "STATEMENT_BASED"` |
| topic + sourceSentence | `sourceReference`: `JSON.stringify({engine:'cpri-ga-rule-based-v1', archetype, topic, sourceSentence})` |
| — | `sourceType: "ORIGINAL"` (Zod enum safe; see cpri-admin.ts:131) |
| — | `difficulty: "MEDIUM"` |
| — | `verificationStatus: "VERIFIED"`, `qualityScore: 90`, `cpriRelevance: 4` |
| — | `knowledgePointId` (optional, links KP → topic) |

## Consumers

1. **Seeder** `scripts/seed-cpri-ga-engine.ts` (tsx):
   - Loads `prisma/cpri-data/modules-part*.ts`; for each KP: `kpToProse` → `generateCpriGa({seed: hash(kp.title), maxPerInput: 4, trapHint: kp.examTrap})` → `mapToDb` → upsert into `CPRIQuestion` (dedup on `text`), link `knowledgePointId`. Logs per module + totals.
   - Re-runnable: deterministic seeds + text dedup make it idempotent.
2. **Route** `src/app/api/cpri/generate/route.ts`:
   - `POST { text, seed?, maxPerInput? }`, Zod-validated, auth-gated via `getCurrentUser` (pattern: `src/app/api/cpri/practice/route.ts`).
   - Returns `CpriGaEngineOutput` JSON; no DB write.

## Testing (vitest, co-located `*.test.ts`)

- rng: seeded determinism, distribution sanity.
- tokenizer: splitting, length filter bounds.
- each archetype: positive trigger → correct structure; near-miss sentence → null.
- distractors: 4 distinct options, correct value present post-shuffle, unit swaps valid, anti-double-negative.
- normalize: seeded shuffle stability, option length symmetry gate (±15% of max; drop-on-violation, no padding).
- validate: rejects dup stems, missing correct, <4 options.
- kpToProse: prose includes coreFact + relatedFacts; trapHint propagated.
- mapToDb: round-trip options/correctOptionIndex; questionType mapping; sourceReference JSON round-trip.
- index: full pipeline on a fixture paragraph yields ≥1 question of expected archetype; same seed → identical output.

Run `npm test` + `npm run typecheck` before done.

## Out of scope (YAGNI)

No Prisma schema changes/migration, no admin UI, no archetype-based DB filtering, no Gemini path,
no user-facing generation page.
