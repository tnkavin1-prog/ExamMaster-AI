# SUPER-APP INTEGRATION BLUEPRINT
**ExamMaster-AI (Gateway) + CPRI Mock Engine (Mock Service) + ACELE (Knowledge OS)**
Status: APPROVED-FOR-PHASE-1 | Authored: 2026-08-07

---

## 1. Objective

Unify three independent codebases into one competitive-exam platform where **ExamMaster-AI is the only portal and identity provider**, and CPRI + ACELE run headlessly as microservices behind it.

| Service | Stack | Port | Role |
|---|---|---|---|
| ExamMaster-AI | Next.js 15 / Prisma+SQLite / NextAuth | 3000 | Portal, API Gateway, Identity Source |
| CPRI Mock Engine Pro v3.0 | FastAPI / PostgreSQL / Celery / Redis | 8000 | Daily 100-Q mock generation & grading |
| ACELE | Fastify / node:sqlite / React+Vite | 8787 | PYQ dedupe, Knowledge Graph, SM-2 |

---

## 2. Verified Current-State Audit (what exists today)

### 2.1 Identity formats are incompatible — this drives the whole auth design
| System | User PK format | Auth mechanism |
|---|---|---|
| ExamMaster | cuid (e.g. `clx...`) | NextAuth JWT (HS256, `NEXTAUTH_SECRET`) |
| CPRI | UUID4 (`sub` claim) | Own JWT (HS256, `JWT_SECRET`) |
| ACELE | `usr_<hex>` string | Opaque bearer token (SHA-256 in DB) |

**Conclusion:** No ID can be shared verbatim across the three DBs. **Email is the only universal join key.** All cross-service identity must bridge via email, with a local mapping table in ExamMaster.

### 2.2 API surfaces confirmed
- **CPRI:** `/api/health`, `/api/auth/{signup,login,refresh,me,...}`, `/api/mock/{daily,history,{mock_id},start,save-answer,bulk-save-answers,{attempt_id}/submit,result/{attempt_id}}`. All mock endpoints require `get_current_user` (JWT, `sub`=UUID).
- **ACELE:** `/health`, `/api/auth/{register,login,logout}`, `/api/me`, `/api/graph`, `/api/concepts`, `/api/concepts/:id`, `/api/search`, `/api/hot`, `/api/ontology`, `/api/quiz/{generate,submit}`, `/api/revision/{plan,session,review,complete}`, `/api/dashboard`, `/api/stats`, `/api/events`. User-scoped endpoints require `requireAuth` (opaque token).
- **ACELE's dedupe surface (UNTAMPERABLE):** `POST /api/ingest` → `kernel.pipeline.ingest()` + `resolver`/`evolution` internals. We never modify, wrap, or bypass this. We only *consume* its read endpoints.

### 2.3 Frontends to be ported
- CPRI: `E:\CPRI\Ai engine\frontend\src\app\(main)` + `src\components\exam` (Mock Player, Daily Dashboard).
- ACELE: `E:\ACELE\apps\web\src\pages\{Graph,Revision,Quiz,Dashboard,Explorer}.tsx` + `api.ts` contracts.

---

## 3. Auth Strategy — "Trusted Gateway" (Decision: DESIGN CHOICE B)

### 3.1 The design
ExamMaster remains the **sole issuer of user sessions**. It never hands NextAuth tokens to the backends. Instead:

1. ExamMaster's server-side proxy calls each backend with:
   - `Authorization: Bearer <SERVICE_API_KEY>` — a static per-backend secret (new env vars `CPRI_SERVICE_API_KEY`, `ACELE_SERVICE_API_KEY`).
   - `X-User-Email: <email>` and `X-User-Id: <exammaster-cuid>` — the canonical identity headers.
2. Each backend gets ONE new additive piece of auth plumbing (no behavior change to existing endpoints' business logic):
   - **CPRI:** new FastAPI dependency `trusted_gateway` (validates service key from `X-Service-Key` or `Authorization`, then upserts-or-fetches the `users` row by email, returns the `User` ORM row). Mock routes switch their `Depends(get_current_user)` → `Depends(trusted_gateway)`. JWT flow remains untouched for the standalone CPRI frontend.
   - **ACELE:** new Fastify `preHandler` `requireGateway` (validates service key, then idempotently `kernel.registry.users.getByEmail(email) ?? create(...)`). Applied to the routes ExamMaster consumes. ACELE's own token auth (`requireAuth`) stays intact; its standalone web app still works.

### 3.2 Why not a shared JWT (Option A)?
- CPRI *can* validate a shared HS256 secret (jose is already there) — but ACELE uses opaque DB tokens, not JWTs; retrofitting JWT verification into ACELE is more invasive than an email-keyed dependency.
- ID formats differ across all three systems; a JWT carries only one ID format and would need a mapping layer anyway.
- **Upgrade path:** Phase 5 can replace `X-User-*` headers with a signed NextAuth JWT verified against `NEXTAUTH_SECRET` in both backends — the header contract we build now is forward-compatible.

### 3.3 Security rules
- Service API keys live ONLY in ExamMaster's server env; the browser never sees them.
- The proxy forwards only allowlisted paths/methods (see §5). `X-User-*` headers are always overwritten server-side, never taken from the client.
- ACELE admin/curator routes (`/api/ingest`, `/api/admin/merge`, `/api/concepts/:id/enrich`) are NOT exposed through the gateway.

---

## 4. API Proxying Strategy (Next.js Route Handlers)

- `src/lib/services/serviceClient.ts` — generic `fetch` wrapper with timeout, service-key header injection, and `ZodError`-safe response handling.
- `src/lib/services/cpri.ts` / `src/lib/services/acele.ts` — typed functions per feature (e.g. `getDailyMock()`, `startMock(id)`, `getGraph()`, `getRevisionPlan()`, `submitReview(...)`).
- `src/schemas/cpri.ts` / `src/schemas/acele.ts` — **Zod schemas for every payload** (enforced per constraint). Every response is `.parse()`d before it reaches a page/component.
- Proxy routes (thin, server-only):
  - `src/app/api/mock-tests/...` → CPRI `/api/mock/...`
  - `src/app/api/pyq/...` → ACELE `/api/...`
  - Each route: `getServerSession(authOptions)` guard → call typed service fn → return validated JSON.
- Error contract: backends' non-2xx map to `{ error: string, status }` with a shared `ApiError` class in `src/lib/services`.

### Endpoint allowlist (Phase 2 + 3)
| ExamMaster route (gateway) | Backend target |
|---|---|
| `GET /api/mock-tests/daily` | CPRI `GET /api/mock/daily` |
| `GET /api/mock-tests/history` | CPRI `GET /api/mock/history` |
| `GET /api/mock-tests/[id]` | CPRI `GET /api/mock/{id}` |
| `POST /api/mock-tests/start` | CPRI `POST /api/mock/start` |
| `POST /api/mock-tests/[attemptId]/save` | CPRI `POST /api/mock/bulk-save-answers` |
| `POST /api/mock-tests/[attemptId]/submit` | CPRI `POST /api/mock/{attemptId}/submit` |
| `GET /api/mock-tests/result/[attemptId]` | CPRI `GET /api/mock/result/{attemptId}` |
| `GET /api/pyq/revision/plan` | ACELE `GET /api/revision/plan` |
| `POST /api/pyq/revision/session` | ACELE `POST /api/revision/session` |
| `POST /api/pyq/revision/review` | ACELE `POST /api/revision/review` |
| `POST /api/pyq/revision/complete` | ACELE `POST /api/revision/complete` |
| `POST /api/pyq/quiz/generate` | ACELE `POST /api/quiz/generate` |
| `POST /api/pyq/quiz/submit` | ACELE `POST /api/quiz/submit` |
| `GET /api/pyq/graph` | ACELE `GET /api/graph` |
| `GET /api/pyq/concepts` | ACELE `GET /api/concepts` |
| `GET /api/pyq/hot` | ACELE `GET /api/hot` |
| `GET /api/pyq/dashboard` | ACELE `GET /api/dashboard` |
| `GET /api/services/health` | Both `/health` (for status banner) |

---

## 5. Database & User Synchronization Strategy (Phase 4)

### Decision: Lazy Idempotent Provisioning + Local Mapping Table (no event bus in v1)
- New Prisma model in ExamMaster:
  ```prisma
  model ServiceUserLink {
    id             String @id @default(cuid())
    userId         String            // FK -> User (Exammaster cuid)
    service        String            // "CPRI" | "ACELE"
    externalUserId String            // UUID4 (CPRI) or usr_* (ACELE)
    createdAt      DateTime @default(now())
    user           User @relation(fields: [userId], references: [id], onDelete: Cascade)
    @@unique([userId, service])
  }
  ```
- Helper `ensureServiceUser(service)` in ExamMaster: if no link exists, call the backend's gateway-provisioning call (idempotent upsert-by-email), store the returned external ID, and cache it in the table. All subsequent proxied calls pass the *external* ID where the backend needs it; otherwise email only.
- **Why this over webhooks/shared Postgres:**
  - Webhook/event bus: CPRI has Redis+Celery, ACELE has none — introducing a broker for one-way user creation is over-engineering for v1 and adds failure modes.
  - Shared Postgres: ExamMaster (SQLite) and ACELE (node:sqlite) would both need migrations; violates "smallest invasive change" and has no payoff since tables diverge.
  - Lazy provisioning is eventually-consistent by construction: a user exists in a backend exactly when they first use that feature. No cron, no dead-letter queues.
- **Upgrade path (Phase 6, optional):** swap `ensureServiceUser`'s HTTP call for a Redis pub/sub (`user.created`) consumed by CPRI; document ACELE hook if it ever grows a broker.

---

## 6. Env / Config Changes (Phase 1)

ExamMaster `.env` additions:
```
CPRI_ENGINE_URL=http://localhost:8000
ACELE_API_URL=http://localhost:8787
CPRI_SERVICE_API_KEY=<generate 64-hex>
ACELE_SERVICE_API_KEY=<generate 64-hex>
```
CPRI `.env` additions: `TRUSTED_GATEWAY_KEYS=["<same-64-hex>"]`
ACELE: `ACELE_SERVICE_API_KEY` env (or `TRUSTED_GATEWAY_KEYS`) in `apps/api` start env.

---

## 7. Execution Plan (gated — no phase starts without approval)

### Phase 1 — Networking & Auth plumbing (CODE)
1. Add env vars to all three projects (as above).
2. ExamMaster: `src/lib/services/serviceClient.ts`, `cpri.ts`, `acele.ts`, Zod schemas, `ServiceUserLink` Prisma model + migration + `ensureServiceUser`.
3. CPRI: `trusted_gateway` dependency in `app/core/deps.py`; swap mock routes to it.
4. ACELE: `requireGateway` preHandler in `packages/api/src/auth.ts`; apply to consumed routes.
5. `src/app/api/services/health` route + status banner in ExamMaster dashboard.
6. Verify: all three run; curl each through gateway with + without service key (expect 401/200 matrix); `npm run typecheck` + CPRI `pytest` + ACELE `npm run typecheck`.

### Phase 2 — CPRI Mock Tests into ExamMaster
1. Port `src/components/exam/*` (Mock Player) + Daily Dashboard → `src/app/(app)/mock-tests/` as client components against the gateway routes.
2. Zod-validate every CPRI payload; render SVG questions via existing `dangerouslySetInnerHTML`-free SVG rendering adapted from CPRI.
3. Verify: full attempt lifecycle (daily → start → answer → submit → result) end-to-end.

### Phase 3 — ACELE Knowledge into ExamMaster
1. Port `Graph.tsx` → `src/app/(app)/knowledge-graph` and `Revision.tsx` → `src/app/(app)/pyq-revision` (SM-2 flow: plan → session → review → complete).
2. Port `Quiz.tsx`/`Dashboard.tsx` read-only widgets as needed. ACELE's `/api/ingest` and admin surfaces stay closed.
3. Verify: revision plan loads due items; review posts update `nextRevisionAt` (visible on refresh).

### Phase 4 — Sync verification
1. Confirm `ServiceUserLink` rows created on first use of each feature; simulate new-registration → first mock → first revision and prove no manual seeding needed.

### Phase 5 (post-v1 hardening, optional)
- Replace `X-User-*` headers with signed shared-secret JWT (NextAuth secret) validated in both backends.

---

## 8. Risks & Guardrails

| Risk | Mitigation |
|---|---|
| Breaking ACELE dedupe law | We only add an auth preHandler + read-only consumption. No edits to `kernel.pipeline`, `resolver`, `evolution`, or the ingest route. |
| Service key leakage | Server-only env vars; proxy overwrites auth headers; no `NEXT_PUBLIC_` exposure. |
| Zod drift vs backend | Keep schemas centralized in `src/schemas/`; add a smoke test that pings live backends and validates (opt-in test). |
| Port collisions | Fixed ports 3000/8000/8787; health banner surfaces outages rather than hard-failing pages. |
| Latency of proxied calls | Route handlers only; no client-side fetches to backends; CPRI result payloads streamed as one JSON (already the case). |
| Dual-login confusion (standalone CPRI/ACELE frontends still running) | Document that the unified portal is ExamMaster; standalone UIs remain dev-only tools. |

---

## 9. Deliverable Checklist (Phase 1 gate — DONE)
- [x] ExamMaster env updated + documented in `.env.example`
- [x] `src/lib/services/*` + `src/schemas/{cpri,acele}.ts` typecheck
- [x] `ServiceUserLink` migration applied (`prisma db push`; engine DLL copy deferred to server restart)
- [x] CPRI `trusted_gateway` dep + route swap, pytest green (7 passed, 17 pre-existing skips)
- [x] ACELE `requireAuthOrGateway` preHandler, typecheck green
- [x] Gateway health route returns 200/401 matrix as expected

---

## 10. Execution Log (all phases approved 2026-08-07)

### Phase 1 — Networking & Auth plumbing ✅
- CPRI: `service_api_keys` in config, `trusted_gateway` dep (`X-Service-Key` or `Authorization: Bearer`), `GET /api/gateway/provision`, mock routes swapped, `SERVICE_API_KEYS=["dev-cpri-service-key"]` in `.env`.
- ACELE: `requireAuthOrGateway` preHandler (opaque token OR `X-Service-Key`+`X-User-Email`), `GET /api/gateway/provision`, 9 consumed routes swapped (quiz/generate, quiz/submit, revision/{plan,session,review,complete}, dashboard, stats, events), key from `ACELE_SERVICE_API_KEY` env.
- ExamMaster: env vars, `src/schemas/{cpri,acele}.ts`, `src/lib/services/{serviceClient,cpri,acele,gateway}.ts`, `ServiceUserLink` Prisma model, `GET /api/services/health` + `ServiceStatusBanner` on dashboard.
- Verified live: CPRI provision 200 + no-key 401 + `/api/mock/daily` 200; ACELE provision 200 (user created) + bad-key 401 + `/api/revision/plan` 200; gateway health reports both correctly.

### Phase 2 — Mock Tests ✅
- Gateway routes under `src/app/api/mock-tests/`: daily, history, `[mockId]`, start, `[attemptId]/save`, `[attemptId]/submit`, result.
- Pages ported from CPRI frontend: `/mock-tests`, `/mock-tests/exam/[mockId]`, `/mock-tests/result/[attemptId]`, `/mock-tests/history`; components `src/components/mock-tests/{svg-viewer,question-card}.tsx`; store `src/stores/mock-exam.ts`.
- All CPRI payload contracts verified against `mock_service.py` + routes (`question_to_dict`, start, bulk-save, submit, result).

### Phase 3 — ACELE Knowledge ✅
- Gateway routes under `src/app/api/pyq/`: revision plan/session/review/complete, graph, hot, quiz generate/submit.
- Pages: `/knowledge-graph` and `/pyq-revision` (SM-2 flow) — built against the live Fastify contracts (ACELE's own Vite pages were out of sync with them).
- ACELE ingest/dedupe pipeline untouched.

### Phase 4 — Sync verification ✅ (service level)
- Lazy provisioning proven: users auto-created in CPRI (UUID) and ACELE (`usr_*`) on first gateway call; `ServiceUserLink` rows created by `cpriUserId`/`aceleUserId` helpers (cached, never re-provisioned). Browser-session E2E requires clicking through the UI on a live account.

### Phase 5 (optional hardening, deferred by design)
- Replace `X-User-*` headers with signed NextAuth JWT verified in both backends. Not needed for v1.

### Operating notes
- Start CPRI: existing `start-cpri.bat` (needs Postgres/Redis).
- Start ACELE: `E:\ACELE\start-acele.bat` (sets `ACELE_SERVICE_API_KEY`, `ACELE_DB=data/acele.db`, CWD repo root, runs `node packages/api/dist/index.js`). IMPORTANT: do NOT use `npm run start` from the repo root — npm workspace scripts run with CWD `packages/api`, which resolves `data/acele.db` to an empty `packages/api/data/acele.db`. Rebuild after source changes: `npm run build -w @acele/api`.
- ExamMaster keys must match: `CPRI_SERVICE_API_KEY` ↔ CPRI `SERVICE_API_KEYS`; `ACELE_SERVICE_API_KEY` ↔ ACELE env.
- ACELE universe: the 289-concept dataset from early verification was an ad-hoc ingest whose source file was not preserved. Reproducible universe = demo set (`ACELE_SEED=1` → `kernel.ensureDemo()`, 6 questions/~30 concepts/~84 relations) + `npm run ingest -w @acele/tools -- <file.json|jsonl|txt> [--db path]`. Ingest the real PYQ dataset when available.
