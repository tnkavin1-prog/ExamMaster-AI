# Reasoning Engine — Analysis & Improved Architecture

> **Status:** Design locked. Implementation not yet started.
> **Owner:** ExamMaster-AI / Reasoning module
> **This file is the source of truth.** Resume work from `PROGRESS.md` in this folder.

This document does two things the brief asked for:

1. **Phase 1 — Analysis.** Read the research PDF (`Executive Summary.pdf`) end to end and find what is missing, weak, or contradictory.
2. **Phase 2 — Improvement.** Redesign every module so the final system is materially better than the PDF, and lock the architecture we will build.

Nothing here is downgraded from the PDF. Everything is either kept or strengthened.

---

## 0. The one decision that changes everything

The PDF treats non-verbal figures as **images**: generate an SVG/PNG on a backend microservice, store it on a CDN/object store, put a `imageUrl` in the question row, and use **perceptual hashing on rendered images** for duplicate detection.

That directly contradicts the primary requirement: *no PNG, no stored assets, no image APIs, every figure drawn mathematically, every attempt different.*

So we invert it.

> **A figure is never an image. A figure is a pure function `render(generatorId, seed, params) → SVG`.**
>
> We store **nothing** but a tiny descriptor: `{ generatorId, seed, params }` (tens of bytes). The picture is reconstructed deterministically, identically, on any device, every time, by running code. There is no asset, no CDN, no upload, no cache to invalidate, no hash of a bitmap.

Everything good flows from this:

| Consequence | Why it matters |
|---|---|
| **Infinite unique questions at ~zero storage** | A "question" is a 30-byte seed, not a row + an image blob. |
| **Client-side generation** | Sub-millisecond render. No image microservice, no Redis image cache, no job queue, no Celery — all of which the PDF proposes and we delete. |
| **True scalability to millions** | Generation cost is on the user's device. The server does auth, grading, and analytics only. |
| **Trustable grading** | The server re-derives the correct answer from `(generatorId, seed)` — it never trusts the client's claimed answer. The seed is the single source of truth. |
| **Real duplicate detection** | Compare *structural specs* (canonical hash of the figure's logical description), not pixels. Exact and cheap. |
| **Perfect reproducibility** | A user reports "Q is wrong" → they send the seed → we render the exact same figure to debug. Shareable practice links are just seeds. |
| **Accessibility for free** | Because we know the figure's *structure* (not just pixels), we can emit a real, meaningful ARIA description and a colorblind-safe palette automatically. |

This is the single biggest upgrade over the PDF and it dictates the rest of the architecture.

---

## Phase 1 — Analysis of the research document

### 1.1 What the PDF gets right (keep)
- Comprehensive syllabus mapping across SSC / RRB / CPRI / Banking / PSC / Defence with weightages.
- The full topic catalogue (verbal + non-verbal) is solid and we adopt it wholesale.
- The instinct toward templated generation + variable substitution + distractor generation.
- Difficulty taxonomy Beginner→Expert and the idea of an adaptive ladder.
- Psychometric validation via IRT, human-in-the-loop review, user "report issue" loop.
- UI/UX intent: one-question-per-screen, keyboard shortcuts, dark mode, responsive.

### 1.2 Weaknesses, gaps, and contradictions (fix)

**Architecture / storage**
- **A1. Image-as-asset contradiction** (see §0). The data model's `imageUrl`, CDN storage, and "perceptual hashing on rendered images" all violate the no-stored-assets rule. → Replace with figure specs + structural hashing.
- **A2. Over-built infra.** Redis image cache, job queue, Celery, pre-generated pools, image microservice — all exist only to serve *stored images*. With deterministic client generation they are dead weight. → Delete them.
- **A3. Questions stored as rows.** The PDF stores every generated question. With infinite generation that's an unbounded table of disposable content. → Store only **attempted/bookmarked instances** as seeds, plus ability state.
- **A4. No determinism primitive.** It says "use random seeds" but never defines a seeded PRNG, so "regenerate the same figure" is impossible as written. → Mandatory seedable PRNG; `Math.random` banned in the engine.

**Correctness (the highest risk for an exam product)**
- **A5. No figure verification.** "Images should remain mathematically correct regardless of randomness" is asserted, never enforced. A rotation generator can accidentally make two options identical, or make the "correct" answer ambiguous. → Every generator ships a **validator**; generation retries until invariants hold.
- **A6. Distractors are naive.** "rotate 90° as distractor" can collide with the correct answer or with another distractor. → Distractors are **named misconceptions** with guaranteed structural distinctness (canonical hash) and a minimum visual/logical distance.
- **A7. Verbal correctness hand-waved.** "words drawn from a thematic list" with no curated semantics will produce wrong analogies/odd-one-out. → A curated, typed **lexical ontology** (categories + verified relations), reviewable, not free-text.
- **A8. Counting-figures / dice / cubes under-specified.** "shapes count, overlap scenario" and "draw isometric cube" aren't algorithms. → Concrete, provably-correct algorithms (triangle/rectangle enumeration; standard dice-opposite convention; net→cube adjacency model; painted-cube cut counts).

**Adaptivity & psychometrics**
- **A9. "Staircase or Bayesian" is vague** and conflates two different things: *intrinsic difficulty* (continuous) and *exam level* (a preset/config). → Separate them. Continuous difficulty `b`; exam presets constrain topic-mix + difficulty band + timing. Ability via a lightweight **Elo/IRT (2PL)** estimate, per topic.
- **A10. Difficulty is declared, not measured.** Tags are assigned by hand. → Each generator declares a *predicted* difficulty from its parameters; live attempt data calibrates it (online).

**Coverage gaps (missing question types the syllabus implies)**
- Clocks (angle/ reflection of clock), Calendars (day-of-week), Input–Output machines, Data Sufficiency, Cause & Effect, Statement–Course of Action, Decision Making, Syllogism **with rendered Venn**, Missing-number matrices, Dictionary/word-ordering, Painted-cube cutting, Multi-view dice consistency, Dot-situation, Shape-construction/assembly, Figure-completion (incomplete pattern), Rule-detection (deduce the transformation). → Added to the registry (§2.4 catalogue).

**Accessibility**
- **A11. Alt-text "mirror image puzzle" is useless.** → Because we own the structure, emit a real description ("A capital letter F rotated 90° clockwise; choose its mirror across a vertical axis"), colorblind-safe palettes, full keyboard option navigation, `prefers-reduced-motion` for ripple, scalable zoom.

**Internationalization**
- **A12. i18n ignored for content.** The host app already supports en/ta/hi. Verbal reasoning is language-bound. → Lexicons are per-language; non-verbal figures are language-neutral with localized prompts/explanations.

**Testing**
- **A13. IRT is proposed but no generator-level tests.** → **Property-based tests** (every seed satisfies invariants) + **golden SVG snapshots** + a self-check that the engine can re-solve its own output.

---

## Phase 2 — The improved architecture

### 2.1 Guiding principles
1. **Pure, deterministic, isomorphic core.** The engine is framework-free TypeScript. Same code runs in the browser and on the Node server (for grading/verification). No DOM, no `Date.now()`, no `Math.random()` inside it.
2. **A figure is a spec, not a picture.** Generators emit a *scene graph* + a *solution trace*; a renderer turns the scene graph into SVG.
3. **Generate → Validate → (retry) → Serve.** Nothing reaches a user until invariants pass.
4. **The seed is the source of truth.** Client renders from the seed; server grades from the seed.
5. **Build on the existing app, don't fork it.** Reuse Next.js 15 + Prisma + Zustand + Tailwind + shadcn already in `ExamMaster-AI`. Add a module; don't replace the platform. **Reasoning generation does not use Gemini** — it's fully procedural. (Gemini stays for the existing notes/vocabulary features.)

### 2.2 Layered design

```
┌─────────────────────────────────────────────────────────────┐
│  Next.js App (existing ExamMaster-AI)                        │
│  /reasoning  routes · React question UI · Zustand session    │
└───────────────┬──────────────────────────┬──────────────────┘
                │ imports                   │ server actions / API
                ▼                           ▼
┌───────────────────────────┐   ┌──────────────────────────────┐
│  @reasoning/engine (pure)  │   │  Server: grade & persist      │
│  ─────────────────────────│   │  ─────────────────────────────│
│  • rng (seeded PRNG)       │   │  • re-derive answer from seed │
│  • vector core (geometry)  │   │  • update ability (Elo/IRT)   │
│  • scene graph → SVG       │   │  • write Attempt + DailyStat  │
│  • generator registry      │   │  • analytics aggregation      │
│  • validators              │   │  (Prisma → SQLite→Postgres)   │
│  • difficulty model        │   └──────────────────────────────┘
│  • adaptive selector       │
│  • i18n lexicons           │
└───────────────────────────┘
        ▲ same package runs in BOTH columns (isomorphic)
```

### 2.3 The engine package — internal modules

| Module | Responsibility | Notes |
|---|---|---|
| `rng/` | Seedable PRNG (`mulberry32`/`xoshiro128**`) with `int`, `float`, `pick`, `shuffle`, `weighted`. | Deterministic. The only randomness source allowed in the engine. |
| `core/` | Geometry & vector primitives: points, polygons, transforms (rotate/reflect/scale/translate), matrices, path building, canonical normalization. | Pure math; unit-tested to the pixel. |
| `scene/` | Scene-graph types (`Group`, `Path`, `Circle`, `Polygon`, `Text`, `Line`) → deterministic **SVG string** serializer. Also emits the **structural canonical form** used for hashing & a11y text. | Renderer is isomorphic; Canvas adapter only for animated ripple (water). |
| `generators/` | One module per question type. Each exports `generate(ctx) → QuestionInstance`. | Registry pattern; see §2.4. |
| `validate/` | Invariant checks shared by all generators (unique correct, N distinct options, solvable, distance ≥ threshold). | Generation loops until pass or budget exhausted, then falls back to a safe seed. |
| `difficulty/` | Maps generator params → predicted difficulty `b` (continuous, ~ −3..+3) and an exam-level bucket. | Calibrated later by live data. |
| `adaptive/` | Per-topic ability `θ`; selects next generator + difficulty band to target ~70–80% success. | Elo update online; IRT 2PL offline calibration. |
| `lexicon/` | Typed verbal knowledge: categories, ordered/relational word sets per language (en/ta/hi). | Reviewed content, not free text. |
| `i18n/` | Prompt + explanation templates per language. | Figures language-neutral. |
| `index.ts` | Public API: `generateQuestion`, `regenerate(seed)`, `grade`, `describe` (a11y). | |

### 2.4 The generator contract

Every generator — verbal or non-verbal — returns the **same shape**, so the UI and grader never special-case:

```ts
interface QuestionInstance {
  // identity / reproducibility
  generatorId: string;          // e.g. "nv.mirror.letter"
  seed: number;                 // reproduces this exact instance
  params: Record<string, unknown>;

  // taxonomy & metadata (PDF §metadata, kept + extended)
  topic: string;                // "Mirror Images"
  subtopic: string;
  examTags: string[];           // ["SSC CGL","RRB NTPC",...]
  difficulty: number;           // continuous b (predicted), plus...
  level: 'BEGINNER'|'EASY'|'MEDIUM'|'HARD'|'SSC'|'RRB'|'CPRI'|'EXPERT'|'OLYMPIAD';
  estimatedTimeSec: number;
  learningObjective: string;

  // content
  prompt: LocalizedText;        // language-aware
  stem?: Scene;                 // optional figure for the question body
  options: Array<{
    id: string;
    text?: LocalizedText;       // verbal option
    scene?: Scene;              // non-verbal option (rendered to SVG)
    misconception?: string;     // which wrong idea this distractor encodes
  }>;
  correctOptionId: string;

  // teaching (PDF asked for explanation+shortcut+alt method — made first-class)
  solutionTrace: Step[];        // structured, machine-generated from the rule
  explanation: LocalizedText;   // rendered from solutionTrace
  shortcut?: LocalizedText;
  alternativeMethod?: LocalizedText;

  // integrity & a11y
  structuralHash: string;       // for duplicate detection (not pixels)
  a11yDescription: LocalizedText;
}
```

Key point: `explanation`, `shortcut`, and `alternativeMethod` are **derived from `solutionTrace`**, which the generator already knows because it *built* the figure. The PDF's "reverse the generation steps" idea, made rigorous.

### 2.5 Generator catalogue (registry)

**Non-verbal (procedural figures — top priority):**
`nv.mirror.*` (shape/letter/word), `nv.water.*` (with ripple, reduced-motion aware), `nv.paperfold.punch`, `nv.paperfold.cut`, `nv.cube.net`, `nv.cube.3d-view`, `nv.cube.painted` (cut-cube counts), `nv.dice.opposite`, `nv.dice.multiview`, `nv.embedded`, `nv.hidden`, `nv.matrix.2x2`, `nv.matrix.3x3`, `nv.matrix.missing-number`, `nv.analogy.figural`, `nv.classification.figural`, `nv.series.figural`, `nv.completion.pattern`, `nv.completion.incomplete`, `nv.count.triangles`, `nv.count.rectangles`, `nv.count.lines`, `nv.dot-situation`, `nv.shape-assembly`, `nv.rule-detect`, `nv.symmetry`, `nv.rotation`, `nv.odd-one-out.figural`.

**Verbal:**
`v.analogy.semantic`, `v.analogy.number`, `v.analogy.symbol`, `v.classification.*`, `v.series.number`, `v.series.letter`, `v.series.alphanumeric`, `v.coding.substitution`, `v.coding.caesar`, `v.coding.symbol`, `v.blood-relations`, `v.direction-sense`, `v.ranking`, `v.seating.linear`, `v.seating.circular`, `v.puzzle.floor`, `v.puzzle.scheduling`, `v.syllogism` (+ rendered Venn), `v.venn`, `v.statement-conclusion`, `v.statement-assumption`, `v.statement-action`, `v.cause-effect`, `v.data-sufficiency`, `v.input-output`, `v.clock.angle`, `v.clock.reflection`, `v.calendar.day`, `v.dictionary-order`, `v.arithmetic-reasoning`, `v.decision-making`.

Each entry: `generate`, `validate`, `predictDifficulty`, `describe`, exam-tag weights, i18n keys.

### 2.6 Rendering: why SVG-first
- **SVG** is the primary renderer: crisp at any zoom, serializable (deterministic strings → golden snapshot tests), inspectable, printable, accessible (titles/desc/roles), and produced identically on server and client.
- **Canvas** adapter only where we need cheap animation (water ripple). It honors `prefers-reduced-motion` and always has a static SVG fallback.
- **Konva / Fabric.js: rejected.** They add bundle weight and stateful scene objects we don't need; our scene graph + SVG serializer is smaller, testable, and isomorphic. (We keep the *option* open behind the renderer interface, but don't ship them.)

### 2.7 Adaptive & difficulty engine (improved)
- **Two axes, not one.** `b` = continuous intrinsic difficulty (predicted by the generator from its params, e.g. number of folds, sequence length, symmetry of distractors). `level`/exam-preset = a config selecting topic mix + an allowed `b`-band + per-question time budget. The PDF collapsed these; we separate them.
- **Ability `θ` per topic**, stored per user. Online update after each answer (Elo-style: `θ += K·(correct − p)` where `p` is the 2PL expected success). Offline, periodically refit item `a,b` from aggregated attempts (IRT 2PL) to calibrate the generators' predictions.
- **Selection policy:** target ~70–80% success → pick generators whose calibrated `b ≈ θ`. Mix in spaced-repetition of the user's weak topics (reuse the host app's analytics).
- **Presets:** "SSC-level", "RRB-level", "CPRI-level", "Bank-PO", "Adaptive", "Olympiad" — each a declarative config, not new code.

### 2.8 Data model (minimal — generation is free, only outcomes are stored)

We **add** to the existing Prisma schema; we don't store generated questions or images.

```prisma
// A reasoning attempt = the SEED (reproduces the question) + the outcome.
model ReasoningAttempt {
  id            String   @id @default(cuid())
  userId        String
  generatorId   String          // e.g. "nv.paperfold.punch"
  seed          Int             // reproduces the exact instance
  paramsJson    Json            // generator params (for fast re-render / audit)
  topic         String
  level         String
  difficultyB   Float           // predicted b at serve time
  selectedId    String?         // chosen option id (null = skipped)
  correctId     String          // re-derived server-side from the seed
  isCorrect     Boolean
  timeSpentMs   Int
  createdAt     DateTime @default(now())
  user User @relation(fields:[userId], references:[id], onDelete: Cascade)
  @@index([userId, topic])
  @@index([generatorId])
}

// Per-user, per-topic ability for the adaptive engine.
model ReasoningAbility {
  id        String  @id @default(cuid())
  userId    String
  topic     String
  theta     Float   @default(0)   // ability estimate
  attempts  Int     @default(0)
  updatedAt DateTime @updatedAt
  user User @relation(fields:[userId], references:[id], onDelete: Cascade)
  @@unique([userId, topic])
}

// Offline-calibrated generator stats (IRT). Optional, populated by a job.
model GeneratorCalibration {
  generatorId String @id
  aParam      Float  @default(1)  // discrimination
  bParam      Float  @default(0)  // difficulty
  attempts    Int    @default(0)
  pCorrect    Float  @default(0)
  avgTimeMs   Int    @default(0)
  flagged     Boolean @default(false)
  updatedAt   DateTime @updatedAt
}

// User-reported issues (PDF's feedback loop) — also stores the seed to reproduce.
model ReasoningReport {
  id          String @id @default(cuid())
  userId      String
  generatorId String
  seed        Int
  paramsJson  Json
  reason      String
  status      String @default("OPEN") // OPEN | REVIEWED | FIXED | REJECTED
  createdAt   DateTime @default(now())
}
```

Bookmarks reuse the existing `Bookmark` model (add a `REASONING` type + store the seed in the note/JSON). No new image tables, no CDN, no blob storage.

### 2.9 API / server actions
Grading **never trusts the client**. Flow:
1. Client asks for the next item → server (or client, for practice) calls `adaptive.select(userId)` → returns `{ generatorId, seed, params }` (+ rendered scene for SSR, optional).
2. Client renders from the seed and the user answers.
3. Client submits `{ generatorId, seed, selectedOptionId, timeSpentMs }`.
4. Server calls `engine.grade(generatorId, seed, selectedOptionId)` → **re-derives** the correct option from the seed, returns correctness + `solutionTrace`/explanation, updates `ReasoningAbility`, writes `ReasoningAttempt` + `DailyStat`.

Endpoints (Next.js route handlers / server actions):
`POST /api/reasoning/next` · `POST /api/reasoning/grade` · `GET /api/reasoning/explain?gen=&seed=` · `POST /api/reasoning/report` · `GET /api/reasoning/analytics`.

### 2.10 Integrity, anti-repetition, duplicate detection
- **Anti-repetition:** keep a rolling set of recent `structuralHash`es per user (client + last-N server side); reject collisions before serving.
- **Duplicate detection:** structural hash of the *logical spec*, not pixels (PDF's perceptual-hash-on-bitmap replaced).
- **Validation invariants** (enforced every generation): exactly one correct option; all options structurally distinct; correct option is uniquely derivable (no ambiguity); options meet a minimum distance; figure stays inside the viewBox; verbal facts come only from the typed lexicon.

### 2.11 Accessibility (real, not nominal)
- Auto-generated structural `desc`/`title` per figure (we know the structure).
- Colorblind-safe palette tokens; never encode the answer in hue alone.
- Full keyboard: `A–E`/`1–5` select, `Enter` submit, `N/P` next/prev, `?` shortcuts, focus-visible rings.
- `prefers-reduced-motion` disables ripple; `prefers-contrast` boosts strokes.
- Each option is a labelled radio with an `aria-describedby` pointing at its figure description.

### 2.12 Testing strategy
- **Property-based (fast-check):** for thousands of seeds per generator, assert invariants (one correct, distinct options, solvable, in-bounds, hash stable).
- **Golden snapshots:** fixed seeds → fixed SVG strings; diff on change.
- **Self-solve:** the engine re-solves its own output and must match `correctOptionId`.
- **Difficulty monotonicity:** higher params ⇒ higher predicted `b`.
- **i18n:** every prompt/explanation key resolves in en/ta/hi.

---

## 3. Why this is better than the document (point by point)

| PDF approach | Our approach | Benefit |
|---|---|---|
| Store SVG/PNG on CDN, `imageUrl` per question | Store nothing; render from `(generatorId, seed)` | Infinite questions at ~0 storage; no asset pipeline |
| Backend image microservice + Redis cache + Celery queue + pre-gen pools | Pure client-side deterministic generation | Sub-ms render; deletes 4 infra components; scales to millions |
| Store every generated question as a row | Store only attempted seeds + ability | Bounded DB; questions are disposable & free |
| "Use random seeds" (undefined) | Mandatory seeded PRNG; `Math.random` banned | Reproducibility, shareable links, debuggable reports |
| Figures "mathematically correct" (asserted) | Validators + self-solve + property tests | Correctness *enforced*, not hoped |
| Distractors = "rotate 90°" | Named misconceptions + distinctness guarantees | No accidental duplicate/ambiguous options |
| Perceptual hash on bitmaps | Structural hash of the logical spec | Exact, cheap, no rendering needed |
| One difficulty ladder (level = difficulty) | Continuous `b` **and** exam presets, separated | Real adaptivity + faithful exam emulation |
| "Staircase or Bayesian" | Elo online + IRT 2PL offline calibration | Measured, self-correcting difficulty |
| Alt-text "mirror image puzzle" | Structural a11y description + CB-safe palette | Genuinely usable by screen-reader/low-vision users |
| i18n absent | Per-language lexicons; language-neutral figures | Serves en/ta/hi (matches host app) |
| Konva/Fabric suggested | Scene-graph → SVG (Canvas only for ripple) | Smaller, testable, isomorphic, server-renderable |
| Counting/dice/cube hand-waved | Concrete provable algorithms | Trustworthy on the hardest figure types |

---

## 4. Tech stack (final, building on the existing app)
- **Framework:** Next.js 15 (App Router) + TypeScript — *already present*.
- **Engine:** standalone pure-TS package under `src/reasoning/engine` (no React, no DOM), isomorphic.
- **Rendering:** custom scene-graph → SVG; React wrapper component. Canvas adapter for ripple only.
- **State:** Zustand (session/quiz), reuse existing stores pattern.
- **DB/ORM:** Prisma → SQLite (dev) → Postgres (prod) — *already configured this way*.
- **Styling:** Tailwind + shadcn/ui — *already present*.
- **Charts:** Recharts (analytics/heatmaps) — *already present*.
- **Testing:** Vitest + fast-check + SVG snapshot tests (to add).
- **No new external services.** No Gemini for reasoning, no image API, no CDN, no queue.

---

## 5. Implementation roadmap (resumable — track in `PROGRESS.md`)

- **M0 — Engine foundation:** `rng`, `core` geometry, `scene`→SVG serializer, generator contract, validator framework, test harness (fast-check + snapshots).
- **M1 — Non-verbal vertical slice (priority):** mirror, water, paper-fold-punch, 2×2/3×3 matrix, embedded, counting-triangles — each with generate/validate/describe/difficulty + tests.
- **M2 — Verbal core:** series, analogy, coding, blood-relations, direction-sense, syllogism(+Venn), classification — with the typed lexicon (en first).
- **M3 — Adaptive + difficulty:** ability model, selection policy, exam presets, anti-repetition.
- **M4 — App integration:** `/reasoning` routes, question UI (keyboard + a11y), session store, grade/next/explain/report endpoints, Prisma migration (the 4 new models).
- **M5 — Analytics & learning:** topic heatmap, weakness detection, PYQ-distribution presets, leaderboards/streaks (reuse host gamification), bookmarks (seed-based).
- **M6 — Calibration & hardening:** IRT calibration job, duplicate-detection sweep, i18n (ta/hi), full a11y audit, perf pass, admin review queue for reports.
- **M7 — Remaining generators:** cubes/dice/painted-cube, input-output, clocks, calendars, data-sufficiency, seating/puzzles, and the rest of the catalogue.

Each milestone is independently shippable; the non-verbal slice (M1) is deliberately first because it's the highest-priority and highest-risk feature.

---

## 6. Open questions for the product owner (non-blocking)
1. **Home for the module:** confirmed inside `ExamMaster-AI` as a `/reasoning` module (assumed yes — that's what's built here).
2. **Languages at launch:** en only for M2, ta/hi in M6 — OK?
3. **Practice vs. timed-test modes:** ship adaptive practice first, full mock-tests later — OK?
4. **Leaderboards:** reuse existing XP/streak gamification, or a separate reasoning ladder?

None of these block M0/M1; they're deferred decisions noted here so we can resume cleanly.
