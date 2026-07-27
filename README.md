# ExamMaster AI

An AI-powered study platform for Indian competitive exam aspirants (SSC, RRB,
Banking, Insurance, UPSC Foundation, State PSC, CGL, CHSL, MTS, Group exams).

Upload your notes → the app extracts key facts, builds vocabulary (with Tamil &
Hindi), generates quizzes with full explanations, and schedules spaced-repetition
revision — all wrapped in a gamified, mobile-friendly interface.

## Features

- **Notes**: upload PDF / DOCX / TXT or paste text; AI extracts facts, dates, names,
  definitions, concepts, formulas. Everything editable.
- **Vocabulary**: auto-generated cards (meaning, pronunciation, part of speech, root,
  synonyms, antonyms, example, memory trick, **Tamil + Hindi**) with **SM-2 spaced
  repetition** — wrong words resurface more often.
- **Quizzes**: 10–100 questions across 7 types (MCQ, fact, concept, vocab, chronology,
  assertion-reason, formula) and 4 difficulties, each with a full explanation engine.
- **Revision**: daily / weekly / monthly / weak-area / vocabulary / flashcard / rapid.
- **Analytics**: accuracy trends, subject performance, vocab growth, study time,
  weak/strong areas (Recharts).
- **Gamification**: XP, levels, badges, study streaks.
- **Bookmarks & global search** across notes, vocab, questions, subjects.
- **Admin panel**: manage subjects & users, import/export data.
- Dark / light mode, responsive, smooth animations.

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · Shadcn UI · Framer Motion ·
Prisma + SQLite · NextAuth · Zustand · Zod · React Hook Form · Recharts ·
Google Gemini (optional, for AI features).

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create the database and seed it (7 subjects, achievements, demo accounts)
npx prisma migrate dev
npm run db:seed

# 3. Run
npm run dev
```

Open http://localhost:3000.

### Demo accounts

| Role  | Email                     | Password     |
|-------|---------------------------|--------------|
| Admin | admin@exammaster.ai       | Admin@123    |
| User  | student@exammaster.ai     | Student@123  |

### Enabling AI (optional but recommended)

The app works without AI (a built-in offline extractor runs automatically). For
rich extraction, vocabulary (incl. Tamil/Hindi) and quiz generation:

1. Get a free key at https://aistudio.google.com/app/apikey
2. Put it in `.env`:
   ```
   GEMINI_API_KEY="your-key-here"
   GEMINI_MODEL="gemini-2.5-flash"
   ```
3. Restart `npm run dev`.

## Environment variables (`.env`)

| Variable          | Purpose                                              |
|-------------------|------------------------------------------------------|
| `DATABASE_URL`    | SQLite path (default `file:./dev.db`)                |
| `NEXTAUTH_SECRET` | Session signing secret (change for production)       |
| `NEXTAUTH_URL`    | App URL (`http://localhost:3000` for dev)            |
| `GEMINI_API_KEY`  | Google Gemini key (optional; offline fallback if blank) |
| `GEMINI_MODEL`    | Gemini model (`gemini-2.5-flash`)                    |

## Switching to PostgreSQL

1. In `prisma/schema.prisma`, set `datasource db { provider = "postgresql" }`.
2. Point `DATABASE_URL` at your Postgres instance.
3. `npx prisma migrate dev`.

The app code is unchanged — the schema uses portable `String`/`Json` fields.

## Useful scripts

| Script             | Description                       |
|--------------------|-----------------------------------|
| `npm run dev`      | Start the dev server              |
| `npm run build`    | Production build                  |
| `npm start`        | Run the production build          |
| `npm run db:seed`  | Seed subjects/achievements/users  |
| `npm run db:studio`| Open Prisma Studio (DB browser)   |

## Production checklist

- [ ] Set a strong `NEXTAUTH_SECRET` (`openssl rand -base64 32`).
- [ ] Move from SQLite to PostgreSQL (see above).
- [ ] Set `NEXTAUTH_URL` to your real domain (https).
- [ ] Restrict the Gemini key and monitor free-tier usage.
- [ ] Store uploads on durable storage (S3/Cloud) instead of local disk.
- [ ] Add a rate limiter in front of `/api/upload` and auth routes.
- [ ] Review/disable demo accounts.

## Security notes

- Passwords hashed with bcrypt; sessions via NextAuth (JWT).
- All routes under the app shell + `/admin` are gated by middleware; admin actions
  re-check the role server-side.
- Inputs validated with Zod; file uploads validated by type and size (≤10 MB).
- Security headers set in `next.config.mjs`.
