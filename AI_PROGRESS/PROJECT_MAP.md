# PROJECT_MAP.md — Complete Project Inventory

## Project Root: C:\Users\tnkav\ExamMaster-AI

---

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 15.1.6 |
| Language | TypeScript | 5.7.3 |
| UI Library | React | 19.0.0 |
| Styling | Tailwind CSS + Shadcn UI | 3.4.17 |
| Animation | Framer Motion | 11.18.0 |
| Backend | Next.js Server Actions + Route Handlers | — |
| Database | SQLite (dev) via Prisma ORM | Prisma 6.3.1 |
| Auth | NextAuth (Credentials + JWT) | 4.24.11 |
| State | Zustand | 5.0.3 |
| Validation | Zod | 3.24.1 |
| Forms | React Hook Form | 7.54.2 |
| Charts | Recharts | 2.15.0 |
| AI | Google Gemini (free tier) | @google/generative-ai 0.21.0 |
| File Parsing | pdf-parse, mammoth | — |
| Passwords | bcryptjs | — |
| Testing | Vitest + fast-check | 2.1.8 / 3.23.2 |
| Icons | Lucide React | 0.469.0 |
| Notifications | Sonner | 1.7.2 |

---

## Folder Structure (Complete)

```
ExamMaster-AI/
├── .env                          # Environment variables (DB, Auth, Gemini)
├── .env.example                  # Template for .env
├── .gitignore
├── .npmrc
├── .next/                        # Build output (git-ignored)
├── ARCHITECTURE.md               # High-level architecture doc
├── README.md                     # Project README
├── Start-ExamMaster.bat          # Windows startup script
├── Start-ExamMaster-Silent.vbs   # Silent startup script
├── components.json               # Shadcn UI config
├── next-env.d.ts
├── next.config.mjs               # Next.js config (security headers)
├── package.json                  # Dependencies & scripts
├── package-lock.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json                 # TypeScript config (@/* alias)
├── tsconfig.tsbuildinfo
├── vitest.config.ts              # Test config (Node env, reasoning/**/*.test.ts)
├── wall.jpg                      # Landing page background
│
├── AI_SPECIFICATION/
│   └── MASTER_SPECIFICATION.md    # THIS FILE — the master prompt
│
├── AI_PROGRESS/                   # All progress tracking documents (35+ files)
│
├── docs/
│   └── reasoning-engine/
│       ├── 00-ANALYSIS-AND-ARCHITECTURE.md  # Engine design doc
│       ├── PLAN-within-topic-depth.md       # Within-topic expansion plan
│       └── PROGRESS.md                       # Engine progress tracker
│
├── prisma/
│   ├── dev.db                    # SQLite database
│   ├── schema.prisma             # 24 Prisma models
│   ├── seed.ts                   # Seeds subjects, achievements, demo users
│   └── migrations/
│       └── 20260609160504_init/
│           ├── migration.sql
│           └── migration_lock.toml
│
├── public/
│   ├── bg.jpg
│   └── bg.webp
│
├── uploads/                      # User-uploaded files (git-ignored)
│
└── src/
    ├── middleware.ts              # Auth gate + admin authorization
    │
    ├── app/                      # Next.js App Router pages
    │   ├── layout.tsx             # Root layout
    │   ├── page.tsx              # Landing page
    │   ├── globals.css           # Global styles
    │   ├── (auth)/               # Auth pages (public)
    │   │   ├── login/page.tsx
    │   │   └── register/page.tsx
    │   ├── (app)/               # Protected app pages
    │   │   ├── layout.tsx
    │   │   ├── loading.tsx
    │   │   ├── dashboard/page.tsx
    │   │   ├── achievements/page.tsx
    │   │   ├── admin/page.tsx
    │   │   ├── analytics/{loading,page}.tsx
    │   │   ├── bookmarks/page.tsx
    │   │   ├── daily-goals/{DailyGoalsClient,page}.tsx
    │   │   ├── profile/page.tsx
    │   │   ├── quiz/{page,[id]/{page,result/page}}.tsx
    │   │   ├── reasoning/page.tsx (MISSING — route is inside (app) or separate)
    │   │   ├── revision/page.tsx
    │   │   ├── search/page.tsx
    │   │   ├── subjects/[slug]/{page,archive,notes,quiz,vocabulary}.tsx
    │   │   └── vocabulary/{page,flashcards}.tsx
    │   └── api/                  # Route handlers
    │       ├── auth/[...nextauth]/route.ts
    │       ├── daily-goals/route.ts
    │       ├── export/route.ts
    │       ├── import/route.ts
    │       └── upload/route.ts
    │
    ├── components/              # React components (46 files)
    │   ├── providers.tsx
    │   ├── admin/{data-tools,subject-manager,user-manager}.tsx
    │   ├── analytics/analytics-charts.tsx
    │   ├── dashboard/dashboard-tabs.tsx
    │   ├── landing/landing-page.tsx
    │   ├── layout/{ambient-background,command-palette,page-transition,
    │   │          sidebar,theme-toggle,topbar}.tsx
    │   ├── notes/{extracted-items-manager,note-card,note-editor,
    │   │         text-note-form,upload-dropzone}.tsx
    │   ├── profile/profile-form.tsx
    │   ├── quiz/{quiz-generator,quiz-player,quiz-result}.tsx
    │   ├── reasoning/{reasoning-quiz,reasoning-test,scene-figure}.tsx
    │   ├── search/search-client.tsx
    │   ├── shared/{bookmark-button,coming-soon}.tsx
    │   ├── ui/{avatar,badge,button,card,dialog,dropdown-menu,input,
    │   │       label,progress,select,separator,skeleton,sonner,
    │   │       tabs,textarea}.tsx
    │   └── vocab/{flashcard-review,generate-vocab-panel,
    │            vocab-edit-dialog,word-card}.tsx
    │
    ├── lib/                     # Shared libraries (20 files)
    │   ├── auth.ts              # NextAuth config
    │   ├── session.ts           # getServerSession helper
    │   ├── prisma.ts            # Prisma client singleton
    │   ├── utils.ts             # cn() helper (clsx + tailwind-merge)
    │   ├── storage.ts           # File storage utilities
    │   ├── icons.ts             # Lucide icon mappings
    │   ├── quiz-meta.ts         # Quiz metadata
    │   ├── extracted-type-meta.ts
    │   ├── vocab-queries.ts     # Vocabulary DB queries
    │   ├── ai/
    │   │   ├── gemini.ts        # Gemini API client (JSON + text generation)
    │   │   ├── quiz.ts          # Gemini-powered quiz generation from notes
    │   │   ├── reasoning.ts     # Gemini-powered reasoning question generation
    │   │   └── vocabulary.ts    # Gemini-powered vocabulary generation
    │   ├── analytics/compute.ts # Analytics calculations
    │   ├── extraction/{extract,parse,rule-based}.ts  # Note extraction
    │   ├── gamification/{xp,achievements}.ts          # XP, levels, streaks
    │   ├── spaced-repetition/sm2.ts                    # SM-2 algorithm
    │   └── reasoning/client.ts   # Client-facing reasoning engine wrapper
    │
    ├── reasoning/engine/        # THE CORE REASONING ENGINE (51 files)
    │   ├── index.ts             # Public API facade (re-exports everything)
    │   ├── types.ts             # Generator contract + QuestionInstance type
    │   ├── generate.ts          # Generate→Validate→Retry loop + grading
    │   ├── registry.ts          # Generator catalogue (Map<id, Generator>)
    │   ├── testset.ts           # Fixed-size quiz generation with band matching
    │   ├── testset.test.ts
    │   ├── core/
    │   │   ├── canonical.ts     # Structural hashing + canonical normalization
    │   │   ├── geometry.ts      # Vector math, transforms, polygon helpers
    │   │   ├── geometry.test.ts
    │   │   └── path.ts          # SVG path data builder
    │   ├── adaptive/
    │   │   ├── index.ts         # Rasch/IRT ability model + question selection
    │   │   └── adaptive.test.ts
    │   ├── rng/
    │   │   ├── index.ts         # Seeded xoshiro128** PRNG
    │   │   └── rng.test.ts
    │   ├── scene/
    │   │   ├── types.ts         # Scene graph node types
    │   │   ├── svg.ts           # Scene → SVG serializer (isomorphic)
    │   │   ├── svg.test.ts
    │   │   ├── palette.ts       # Colorblind-safe palette tokens
    │   │   ├── build.ts         # Scene builder helpers
    │   │   └── types.ts
    │   ├── validate/
    │   │   └── invariants.ts    # 7 universal validation checks
    │   └── generators/
    │       ├── index.ts         # Barrel — imports register all generators
    │       ├── util.ts          # Shared helpers (assembleOptions, distractors)
    │       ├── nv/              # NON-VERBAL generators (19 files, 18 generators)
    │       │   ├── mirror.ts, mirror-figure.ts, mirror.test.ts
    │       │   ├── water.ts
    │       │   ├── matrix.ts
    │       │   ├── count-triangles.ts, count-shapes.ts
    │       │   ├── figural-series.ts, figural-analogy.ts,
    │       │   │   figural-classification.ts
    │       │   ├── dice.ts
    │       │   ├── paperfold.ts
    │       │   ├── embedded.ts
    │       │   ├── venn.ts
    │       │   ├── cube-painted.ts, cube-net.ts
    │       │   ├── paper-clock-dot.ts  (paper-cutting, mirror-clock, dot-situation)
    │       │   ├── completion-complex.ts (completion-pattern, count-complex)
    │       │   └── generators.test.ts
    │       └── verbal/          # VERBAL generators (22 files, ~41 generators)
    │           ├── series.ts, series-plus.ts, series-variations.ts
    │           ├── analogy-variations.ts
    │           ├── coding-plus.ts, coding-variations.ts
    │           ├── blood.ts, blood-variations.ts
    │           ├── direction-final.ts
    │           ├── logic.ts, logic-variations.ts
    │           ├── semantic.ts
    │           ├── math-ops.ts
    │           ├── missing-number.ts, missing-number.verify.test.ts
    │           ├── statement-conclusion.ts
    │           ├── syllogism.ts
    │           ├── datetime.ts (clock + calendar)
    │           ├── alphabet.ts
    │           ├── arithmetic-reasoning.ts
    │           ├── lexicon.ts
    │           └── _analogy_verify.mts
    │
    ├── schemas/                 # Zod validation schemas
    │   ├── auth.ts, note.ts, quiz.ts, vocab.ts
    │
    ├── server/actions/          # Server-side mutations (10 files)
    │   ├── admin.ts, auth.ts, bookmarks.ts, notes.ts,
    │   ├── profile.ts, quiz.ts, reasoning.ts, search.ts,
    │   └── vocabulary.ts
    │
    ├── stores/
    │   └── ui.ts                 # Zustand UI store
    │
    └── types/
        ├── next-auth.d.ts, pdf-parse.d.ts, vocab.ts
```

---

## File Count Summary

| Directory | Files |
|-----------|-------|
| `src/app/` | 32 |
| `src/components/` | 46 |
| `src/lib/` | 20 |
| `src/reasoning/` | 51 |
| `src/schemas/` | 4 |
| `src/server/` | 10 |
| `src/stores/` | 1 |
| `src/types/` | 3 |
| `prisma/` | 4 |
| `public/` | 2 |
| `docs/` | 3 |
| `AI_SPECIFICATION/` | 1 |
| `AI_PROGRESS/` | 35+ |
| Root config files | 12 |
| **Total** | **~224** |

---

## Database Models (24)

| Category | Models |
|----------|--------|
| **Auth** | User, Account, Session, VerificationToken |
| **Content** | Subject, Note, ExtractedItem |
| **Vocabulary** | VocabularyWord, ReviewLog |
| **Quiz** | Quiz, Question, QuizAttempt, AttemptAnswer |
| **Revision** | RevisionSession |
| **Bookmarks** | Bookmark |
| **Gamification** | Achievement, UserAchievement |
| **Analytics** | StudySession, DailyStat |
| **Reasoning** | ReasoningAttempt, ReasoningAbility |
| **Goals** | DailySubjectProgress |

---

## Architecture Diagram (Text)

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser (React/Next client, Zustand stores, Framer Motion)      │
│  ┌────────────┐  ┌──────────────┐  ┌────────────────────────┐   │
│  │ reasoning-  │  │  scene-      │  │  quiz / vocab /       │   │
│  │ quiz.tsx    │  │  figure.tsx  │  │  other components      │   │
│  └──────┬─────┘  └──────┬───────┘  └───────────┬────────────┘   │
│         │               │                      │                  │
│  ┌──────┴───────────────┴──────────────────────┴───────────┐    │
│  │           lib/reasoning/client.ts                        │    │
│  │  (topicGroups, nextQuestion, selectNext, randomSeed)     │    │
│  └──────────────────────┬───────────────────────────────────┘    │
└─────────────────────────┼─────────────────────────────────────────┘
                          │ imports (same isomorphic code)
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│  @reasoning/engine (pure, isomorphic, no DOM)                  │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌─────────────────┐  │
│  │ rng/     │ │ core/    │ │ scene/    │ │ generators/     │  │
│  │ xoshiro  │ │ geometry │ │ SVG ser  │ │ 59 generators    │  │
│  │ PRNG     │ │ vectors  │ │ palette   │ │ nv/ + verbal/   │  │
│  └──────────┘ └──────────┘ └───────────┘ └────────┬────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐            │           │
│  │ registry │ │ generate │ │ validate/ │ ◄──────────┘           │
│  │ Map      │ │ retry    │ │ invariants│                        │
│  └──────────┘ └──────────┘ └───────────┘                        │
│  ┌──────────┐ ┌──────────┐                                      │
│  │ adaptive │ │ testset  │                                      │
│  │ Rasch    │ │ band     │                                      │
│  └──────────┘ └──────────┘                                      │
└─────────────────────────────────────────────────────────────────┘
                          ▲ also imported by
                          │
┌─────────────────────────┼─────────────────────────────────────────┐
│  Server (Next.js)                                                │
│  ┌──────────────────────┴────────────────────────────────────┐   │
│  │ server/actions/reasoning.ts                               │   │
│  │ (recordReasoningAttempt, getReasoningProfile)             │   │
│  │ → re-derives answer from seed → updates ability → awards XP│   │
│  └───────────────────────────────────────────────────────────┘   │
│                              │                                     │
│  ┌───────────────────────────┴──────────────────────────────┐   │
│  │ Prisma → SQLite (dev.db)                                 │   │
│  │ ReasoningAttempt, ReasoningAbility, DailyStat, User      │   │
│  └───────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘

  ┌─────────────────────────────────────────────────────────────┐
  │  Gemini AI (optional, for notes/vocab only)                │
  │  lib/ai/gemini.ts → quiz.ts, vocabulary.ts, reasoning.ts   │
  │  NOT used for reasoning engine questions                    │
  └─────────────────────────────────────────────────────────────┘
```

---

## Risk Analysis

| Risk | Probability | Impact | Mitigation |
|------|-----------|--------|------------|
| djb2 hash collisions in structuralHash | Low | Medium | Monitor; upgrade to SipHash if needed |
| Generator code change breaking seed reproducibility | Medium | High | Never change generator logic without versioning seeds |
| `selectNext` crash on null `best!` assertion | Low | High | Add null check or wrap generateQuestion calls |
| `checkInBounds` is a stub (no real bound checking) | Medium | Medium | Implement proper geometric bound checking |
| `stringDistractors` can return fewer than requested | Low | Low | Add fallback mechanism |
| Test flakiness in adaptive "favors weak topics" | Very Low | Low | Strong theta difference makes it extremely unlikely |

---

## Files That Should NEVER Be Modified

| File | Reason |
|------|--------|
| `prisma/migrations/` | Committed migrations — never edit |
| `node_modules/` | Dependencies — managed by npm |
| `.next/` | Build output — regenerated |
| `uploads/` | User data |
| `tsconfig.tsbuildinfo` | Build cache |

---

## Estimated Complexity

| Module | Complexity | Notes |
|--------|-----------|-------|
| Reasoning Engine Core | HIGH | 51 files, pure math, strict determinism |
| Generator Implementations | VERY HIGH | 59 generators, each with unique logic |
| UI Components | MEDIUM | Standard React + Tailwind patterns |
| Server Actions | MEDIUM | Standard Prisma + Zod patterns |
| Database Schema | MEDIUM | 24 models, well-structured |
| AI Integration | MEDIUM | Gemini client with retry + fallback |
| Auth System | LOW | Standard NextAuth setup |
