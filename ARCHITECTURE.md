# ExamMaster AI — Architecture & Roadmap (Phase 1)

A production-ready study platform for Indian competitive exam aspirants
(SSC, RRB, Banking, Insurance, UPSC Foundation, State PSC, CGL, CHSL, MTS, Group exams).

## Tech Stack (final)

| Layer        | Choice                                                        |
|--------------|---------------------------------------------------------------|
| Framework    | Next.js (App Router, latest) + TypeScript                     |
| Styling      | Tailwind CSS + Shadcn UI + Framer Motion                      |
| Backend      | Next.js Route Handlers + Server Actions                       |
| Database     | **SQLite** (dev) via Prisma ORM — 1-line switch to PostgreSQL |
| Auth         | NextAuth (Credentials + session)                              |
| State        | Zustand                                                       |
| Validation   | Zod                                                           |
| Forms        | React Hook Form                                               |
| Charts       | Recharts                                                      |
| AI           | **Google Gemini** (free tier) for extraction + vocabulary     |
| File parsing | `pdf-parse` (PDF), `mammoth` (DOCX), native (TXT)             |
| Passwords    | bcryptjs                                                      |

## High-Level Architecture

```
Browser (React/Next client components, Zustand stores, Framer Motion)
   │  fetch / server actions
   ▼
Next.js App Router
   ├── Server Components  → read data directly via Prisma
   ├── Server Actions     → mutations (create/edit/delete), Zod-validated
   ├── Route Handlers     → /api/* (upload, AI extract, quiz gen, search, auth)
   └── Middleware         → auth gate + role (USER/ADMIN) authorization
   ▼
Service layer (lib/)  → ai/, extraction/, spaced-repetition/, gamification/, analytics/
   ▼
Prisma Client → SQLite (dev.db)
   ▼
File storage → /uploads (local disk, validated)
External → Google Gemini API (extraction + vocabulary generation)
```

## Folder Structure (target)

```
ExamMaster-AI/
├── prisma/
│   ├── schema.prisma            ✅ (Phase 1 — done)
│   └── seed.ts                  (7 subjects, achievements, demo admin)
├── public/
├── uploads/                     (user files, git-ignored)
├── src/
│   ├── app/
│   │   ├── (auth)/login, register
│   │   ├── (app)/
│   │   │   ├── dashboard/
│   │   │   ├── subjects/[slug]/        → dashboard, notes, vocab, quiz,
│   │   │   │                             revision, analytics, archive
│   │   │   ├── quiz/[id]/ , quiz/[id]/result/
│   │   │   ├── vocabulary/ , vocabulary/flashcards/
│   │   │   ├── revision/
│   │   │   ├── analytics/
│   │   │   ├── bookmarks/
│   │   │   ├── search/
│   │   │   └── profile/
│   │   ├── admin/                       → subjects, notes, vocab, quizzes,
│   │   │                                  questions, users, import/export
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/
│   │   │   ├── upload/
│   │   │   ├── extract/
│   │   │   ├── quiz/generate/
│   │   │   ├── search/
│   │   │   └── export|import/
│   │   ├── layout.tsx, page.tsx, globals.css
│   ├── components/
│   │   ├── ui/                  (Shadcn primitives)
│   │   ├── layout/              (sidebar, topbar, theme toggle)
│   │   ├── notes/ vocab/ quiz/ analytics/ revision/ admin/ shared/
│   ├── lib/
│   │   ├── prisma.ts, auth.ts, utils.ts
│   │   ├── ai/gemini.ts
│   │   ├── extraction/{pdf,docx,txt,extract}.ts
│   │   ├── spaced-repetition/sm2.ts
│   │   ├── gamification/{xp,achievements}.ts
│   │   └── analytics/compute.ts
│   ├── server/actions/         (notes, vocab, quiz, revision, profile, admin…)
│   ├── stores/                 (Zustand: quiz, flashcard, ui)
│   ├── schemas/                (Zod schemas, shared client+server)
│   ├── types/
│   └── middleware.ts
├── .env  /  .env.example
├── components.json  (Shadcn)
├── tailwind.config.ts, postcss.config.js
├── next.config.mjs, tsconfig.json
└── package.json
```

## Database Schema (Phase 1 — done)

Full schema is in `prisma/schema.prisma`. Models:

- **Auth:** User, Account, Session, VerificationToken
- **Content:** Subject, Note, ExtractedItem
- **Vocabulary:** VocabularyWord, ReviewLog (SM-2 spaced repetition)
- **Quiz:** Quiz, Question, QuizAttempt, AttemptAnswer
- **Revision:** RevisionSession
- **Bookmarks:** Bookmark (question / word / note / concept / explanation)
- **Gamification:** Achievement, UserAchievement
- **Analytics:** StudySession, DailyStat

> SQLite note: enum-like fields are `String` with documented allowed values;
> list fields (options, synonyms, antonyms, sourceNoteIds) are `Json`.

## Development Roadmap (phases)

- **Phase 1 — Design** ✅ *(this)* — architecture, folder structure, Prisma schema, roadmap.
- **Phase 2 — Core infra** — scaffold Next.js app, Tailwind+Shadcn, Prisma client,
  NextAuth (register/login, hashing, sessions), middleware authz, seed (subjects +
  achievements + demo admin), base layout + dark/light theme.
- **Phase 3 — Upload + AI extraction** — drag-drop multi-file upload (PDF/DOCX/TXT/text),
  file validation, parsers, Gemini extraction → ExtractedItems, editable notes.
- **Phase 4 — Vocabulary + spaced repetition** — auto-generate vocab (meaning,
  pronunciation, POS, root, syn/ant, example, memory trick, Tamil + Hindi),
  flashcards, vocab quizzes, SM-2 scheduling, wrong-words-more-often.
- **Phase 5 — Quiz + explanation engine** — generate 10–100 unique questions across
  7 types + 4 difficulties, attempt flow, full explanation engine.
- **Phase 6 — Analytics, revision, gamification, bookmarks, search** — Recharts
  dashboards, revision modes, XP/levels/badges/streaks, bookmarks, global search.
- **Phase 7 — Admin, testing, hardening, production checklist** — admin CRUD,
  import/export, security pass, tests, build, deployment notes.

## Run targets (once Phase 2 lands)

```bash
npm install
npx prisma migrate dev      # create SQLite db
npm run db:seed             # subjects + achievements + demo admin
npm run dev                 # http://localhost:3000
```
