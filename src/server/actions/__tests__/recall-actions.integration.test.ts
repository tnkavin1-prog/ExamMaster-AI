/**
 * Recall 2.0 — server action integration tests (sessions, cycles, review,
 * verification trigger). Uses the disposable test DB; the actions' prisma
 * module is swapped for the test client via vi.mock.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/test/recall-db";
import { normalizeText, fingerprint } from "@/lib/reasoning-recall/normalize";

const holder = vi.hoisted(() => ({
  prisma: null as unknown as Awaited<ReturnType<typeof createTestDb>>["prisma"],
  currentUser: null as { id: string } | null,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: new Proxy(
    {},
    { get: (_t, prop: string) => (holder.prisma as unknown as Record<string, unknown>)?.[prop] },
  ),
}));
vi.mock("@/lib/session", () => ({ getCurrentUser: vi.fn(() => holder.currentUser) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/ai/gemini", () => ({
  generateJSON: vi.fn(),
  isGeminiEnabled: vi.fn(() => true),
}));

import { prisma } from "@/lib/prisma";
import {
  startRecallSession,
  submitRecallAnswer,
  skipRecallQuestion,
  getRecallSession,
  getReviewQueues,
  verifyReviewQuestion,
  rejectReviewQuestion,
  editReviewQuestion,
  splitReviewQuestion,
  runVerification,
  resolveSourceConflict,
} from "@/server/actions/reasoning-recall";
import type { PrismaClient } from "@prisma/client";

type Db = PrismaClient;

let db: Db;

beforeAll(async () => {
  const testDb = await createTestDb();
  db = testDb.prisma;
  holder.prisma = db;
});

afterAll(async () => {
  await holder.prisma?.$disconnect().catch(() => undefined);
});

beforeEach(async () => {
  holder.currentUser = null;
  await db.recallQuestion.deleteMany();
  await db.user.deleteMany();
});

async function seedUser(email: string) {
  return db.user.create({ data: { email, name: email.split("@")[0] } });
}

async function seedSource(
  userId: string,
  over: { name?: string; day?: number; subject?: string | null } = {},
) {
  return db.questionSource.create({
    data: {
      userId,
      name: over.name ?? "Day 1",
      cohortDay: over.day ?? 1,
      subject: over.subject ?? null,
      status: "COMPLETED",
      fileType: "TXT",
      filename: "seed.txt",
    },
  });
}

async function seedQuestion(
  sourceId: string,
  over: {
    text?: string;
    verificationStatus?: string;
    options?: string[];
    correctAnswerIndex?: number | null;
    answerStatus?: string;
    topic?: string | null;
  } = {},
) {
  const text = over.text ?? "What is the capital of France?";
  const normalized = normalizeText(text);
  return db.recallQuestion.create({
    data: {
      sourceFingerprint: fingerprint(normalized),
      originalText: text,
      normalizedText: normalized,
      options: over.options ?? ["Paris", "London", "Rome", "Berlin"],
      correctAnswerIndex: over.correctAnswerIndex ?? 0,
      answerStatus: over.answerStatus ?? "KNOWN",
      verificationStatus: over.verificationStatus ?? "VERIFIED",
      topic: over.topic ?? null,
      sources: { create: { sourceId, positionInSource: 0 } },
    },
  });
}

async function start(userId: string, input: Record<string, unknown>) {
  holder.currentUser = { id: userId };
  return startRecallSession(input);
}

describe("recall sessions + cycles (Recall 2.0)", () => {
  it("wires the cycle: session and events carry cycleNumber; cycle created for scope", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id, { subject: "Reasoning" });
    await seedQuestion(source.id);

    const res = await start(user.id, { mode: "TODAYS_RECALL", subject: "Reasoning", size: 5 });
    expect(res.ok).toBe(true);
    if (!res.ok || !res.data) return;
    expect(res.data.cycleNumber).toBe(1);
    expect(res.data.quizSize).toBe(1);

    const session = await db.recallQuizSession.findUnique({
      where: { id: res.data.sessionId },
      select: { subject: true, cycleNumber: true, cohortCutoff: true },
    });
    expect(session?.subject).toBe("Reasoning");
    expect(session?.cycleNumber).toBe(1);

    const events = await db.questionRecallEvent.findMany({ where: { sessionId: res.data.sessionId } });
    expect(events).toHaveLength(1);
    expect(events[0].cycleNumber).toBe(1);

    const cycle = await db.recallCycle.findFirst({ where: { userId: user.id, subject: "Reasoning" } });
    expect(cycle?.cycleNumber).toBe(1);
    expect(cycle?.totalEligible).toBe(1);
    expect(cycle?.seenCount).toBe(1);
    expect(cycle?.status).toBe("COMPLETED"); // pool fully covered
  });

  it("scope-aware stamps (Correction #1): ALL cycle does not leak into subject cycle", async () => {
    const user = await seedUser("a@test.dev");
    const sourceR = await seedSource(user.id, { subject: "Reasoning" });
    const q = await seedQuestion(sourceR.id);

    // Present in the ALL cycle first.
    const resAll = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 5 });
    expect(resAll.ok).toBe(true);
    if (!resAll.ok || !resAll.data) return;

    // The ALL stamp must NOT mark the question seen in the Reasoning cycle.
    const allStamp = await db.userQuestionCycleState.findUnique({
      where: { userId_questionId_subject: { userId: user.id, questionId: q.id, subject: "ALL" } },
    });
    expect(allStamp?.cycleNumber).toBe(1);
    const leaked = await db.userQuestionCycleState.findUnique({
      where: { userId_questionId_subject: { userId: user.id, questionId: q.id, subject: "Reasoning" } },
    });
    expect(leaked).toBeNull();

    // Now present in the Reasoning cycle: its own stamp, its own cycle.
    const resR = await start(user.id, { mode: "TODAYS_RECALL", subject: "Reasoning", size: 5 });
    expect(resR.ok).toBe(true);
    if (!resR.ok || !resR.data) return;
    expect(resR.data.cycleNumber).toBe(1); // fresh cycle for the new scope

    const reasoningStamp = await db.userQuestionCycleState.findUnique({
      where: { userId_questionId_subject: { userId: user.id, questionId: q.id, subject: "Reasoning" } },
    });
    expect(reasoningStamp?.cycleNumber).toBe(1);
    const reasoningCycle = await db.recallCycle.findFirst({ where: { userId: user.id, subject: "Reasoning" } });
    expect(reasoningCycle?.seenCount).toBe(1);

    // The ALL cycle did not absorb this presentation.
    const allCycle = await db.recallCycle.findFirst({ where: { userId: user.id, subject: "ALL" } });
    expect(allCycle?.seenCount).toBe(1);
  });

  it("seenCount increments only for newly-stamped; cycle completes; next cycle is lazy", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    for (let i = 0; i < 4; i++) {
      await seedQuestion(source.id, { text: `Cycle pool question ${i}?` });
    }

    const s1 = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 2 });
    expect(s1.ok).toBe(true);
    if (!s1.ok || !s1.data) return;
    expect(s1.data.quizSize).toBe(2);
    const c1 = await db.recallCycle.findFirst({ where: { userId: user.id, subject: "ALL" } });
    expect(c1?.seenCount).toBe(2);
    expect(c1?.status).toBe("ACTIVE");

    // Second session: must pick the two cycle-unseen questions.
    const s2 = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 2 });
    expect(s2.ok).toBe(true);
    if (!s2.ok || !s2.data) return;
    expect(s2.data.quizSize).toBe(2);
    const c1b = await db.recallCycle.findFirst({ where: { userId: user.id, subject: "ALL" } });
    expect(c1b?.seenCount).toBe(4);
    expect(c1b?.status).toBe("COMPLETED");
    expect(c1b?.completedAt).not.toBeNull();

    // Third session lazily starts cycle 2.
    const s3 = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 2 });
    expect(s3.ok).toBe(true);
    if (!s3.ok || !s3.data) return;
    expect(s3.data.cycleNumber).toBe(2);
    const c2 = await db.recallCycle.findFirst({ where: { userId: user.id, subject: "ALL", cycleNumber: 2 } });
    expect(c2?.status).toBe("ACTIVE");
    expect(c2?.seenCount).toBe(2);
  });

  it("honours subject and cutoffDay filters", async () => {
    const user = await seedUser("a@test.dev");
    const sourceR = await seedSource(user.id, { subject: "Reasoning" });
    const sourceH = await seedSource(user.id, { subject: "History" });
    const sourceH2 = await seedSource(user.id, { subject: "History", day: 5 });
    const qr = await seedQuestion(sourceR.id, { text: "Reasoning only question?" });
    const qh = await seedQuestion(sourceH.id, { text: "History day 1 question?" });
    await seedQuestion(sourceH2.id, { text: "History day 5 question?" });

    const subj = await start(user.id, { mode: "TODAYS_RECALL", subject: "Reasoning", size: 10 });
    expect(subj.ok).toBe(true);
    if (!subj.ok || !subj.data) return;
    expect(subj.data.questions.map((q) => q.id)).toEqual([qr.id]);

    const cutoff = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", cutoffDay: 3, size: 10 });
    expect(cutoff.ok).toBe(true);
    if (!cutoff.ok || !cutoff.data) return;
    const ids = cutoff.data.questions.map((q) => q.id).sort();
    expect(ids).toEqual([qh.id, qr.id].sort());
  });

  it("accepts a session size of 100", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    const texts = Array.from({ length: 100 }, (_, i) => `Bulk question number ${i}?`);
    const rows = texts.map((t) => {
      const normalized = normalizeText(t);
      return {
        sourceFingerprint: fingerprint(normalized),
        originalText: t,
        normalizedText: normalized,
        options: ["A", "B", "C", "D"],
        correctAnswerIndex: 0,
        answerStatus: "KNOWN",
        verificationStatus: "VERIFIED",
      };
    });
    await db.recallQuestion.createMany({ data: rows });
    const created = await db.recallQuestion.findMany({
      where: { originalText: { in: texts } },
      select: { id: true, originalText: true },
    });
    const idByText = new Map(created.map((c) => [c.originalText, c.id]));
    await db.questionSourceLink.createMany({
      data: texts.map((t, i) => ({ questionId: idByText.get(t)!, sourceId: source.id, positionInSource: i })),
    });

    const res = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 100 });
    expect(res.ok).toBe(true);
    if (!res.ok || !res.data) return;
    expect(res.data.quizSize).toBe(100);
    expect(res.data.questions).toHaveLength(100);
  });

  it("rejects duplicate submissions and resumes interrupted sessions", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    await seedQuestion(source.id);

    const res = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 1 });
    expect(res.ok).toBe(true);
    if (!res.ok || !res.data) return;
    const { sessionId, questions } = res.data;

    const first = await submitRecallAnswer({ sessionId, questionId: questions[0].id, selectedIndex: 0, responseTimeMs: 900 });
    expect(first.ok).toBe(true);

    const dup = await submitRecallAnswer({ sessionId, questionId: questions[0].id, selectedIndex: 0, responseTimeMs: 900 });
    expect(dup.ok).toBe(false);

    // Resume: player state re-created from DB.
    const resumed = await getRecallSession(sessionId);
    expect(resumed.ok).toBe(true);
    if (!resumed.ok || !resumed.data) return;
    expect(resumed.data.questions).toHaveLength(1);
    expect(resumed.data.questions[0].answeredAt).not.toBeNull();
    expect(resumed.data.questions[0].isCorrect).toBe(true);
    expect(resumed.data.session.status).toBe("IN_PROGRESS");
  });

  it("skip records a lighter-touch skipped signal, not an incorrect answer", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    await seedQuestion(source.id);

    const res = await start(user.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 1 });
    expect(res.ok).toBe(true);
    if (!res.ok || !res.data) return;
    const { sessionId, questions } = res.data;

    const skipped = await skipRecallQuestion({ sessionId, questionId: questions[0].id });
    expect(skipped.ok).toBe(true);

    const state = await db.userQuestionState.findUnique({
      where: { userId_questionId: { userId: user.id, questionId: questions[0].id } },
    });
    expect(state?.timesSkipped).toBe(1);
    expect(state?.timesIncorrect).toBe(0);
    expect(state?.timesCorrect).toBe(0);
    expect(state?.easeFactor).toBeCloseTo(2.45, 2); // -0.05, not a full lapse (-0.2)
    expect(state?.currentIntervalDays).toBe(0);

    const sq = await db.recallQuizSessionQuestion.findUnique({
      where: { sessionId_questionId: { sessionId, questionId: questions[0].id } },
    });
    expect(sq?.skipped).toBe(true);
    expect(sq?.isCorrect).toBe(false);

    const sess = await db.recallQuizSession.findUnique({ where: { id: sessionId } });
    expect(sess?.skippedCount).toBe(1);
    expect(sess?.incorrectCount).toBe(0);

    const event = await db.questionRecallEvent.findFirst({ where: { sessionId, questionId: questions[0].id } });
    expect(event?.skipped).toBe(true);
    expect(event?.isCorrect).toBe(false);

    // The question is due again (early re-review) but was NOT marked wrong.
    expect(state?.nextDueAt.getTime()).toBeLessThanOrEqual(new Date().getTime() + 1000);
  });

  it("isolates users: B cannot act on A's sessions or questions", async () => {
    const a = await seedUser("a@test.dev");
    const b = await seedUser("b@test.dev");
    const sourceA = await seedSource(a.id);
    await seedQuestion(sourceA.id);
    const qa = await seedQuestion(sourceA.id, { text: "A's unverified question?", verificationStatus: "NEEDS_VERIFICATION" });
    const sourceB = await seedSource(b.id);
    await seedQuestion(sourceB.id, { text: "B's own question?" });

const resA = await start(a.id, { mode: "TODAYS_RECALL", subject: "ALL", size: 1 });
    expect(resA.ok).toBe(true);
    if (!resA.ok || !resA.data) return;

    holder.currentUser = { id: b.id };
    const sess = await getRecallSession(resA.data.sessionId);
    expect(sess.ok).toBe(false);
    const answer = await submitRecallAnswer({ sessionId: resA.data.sessionId, questionId: resA.data.questions[0].id, selectedIndex: 0, responseTimeMs: 100 });
    expect(answer.ok).toBe(false);
    const verify = await verifyReviewQuestion(qa.id);
    expect(verify.ok).toBe(false);
    const queues = await getReviewQueues();
    expect(queues.ok).toBe(true);
    if (!queues.ok || !queues.data) return;
    expect(queues.data.needsVerification.every((q) => q.questionId !== qa.id)).toBe(true);
  });
});

describe("review + verification actions", () => {
  it("verifyReviewQuestion resolves a KNOWN question via SOURCE and is ownership-gated", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    const q = await seedQuestion(source.id, { verificationStatus: "NEEDS_VERIFICATION" });

    holder.currentUser = { id: user.id };
    const res = await verifyReviewQuestion(q.id);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.data) return;
    expect(res.data.status).toBe("VERIFIED");
    expect(res.data.source).toBe("SOURCE");

    const row = await db.recallQuestion.findUnique({ where: { id: q.id } });
    expect(row?.verificationStatus).toBe("VERIFIED");
    expect(row?.verificationNote).toBeNull();
  });

  it("runVerification is idempotent (only NEEDS_VERIFICATION rows processed)", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    await seedQuestion(source.id, { text: "Needs verify A?", verificationStatus: "NEEDS_VERIFICATION" });
    await seedQuestion(source.id, { text: "Needs verify B?", verificationStatus: "NEEDS_VERIFICATION" });
    await seedQuestion(source.id, { text: "Already verified?", verificationStatus: "VERIFIED" });

    holder.currentUser = { id: user.id };
    const first = await runVerification({ sourceId: source.id });
    expect(first.ok).toBe(true);
    if (!first.ok || !first.data) return;
    expect(first.data.processed).toBe(2);

    const second = await runVerification({ sourceId: source.id });
    expect(second.ok).toBe(true);
    if (!second.ok || !second.data) return;
    expect(second.data.processed).toBe(0);
  });

  it("reject / edit / split review actions update the bank correctly", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    const q = await seedQuestion(source.id, { verificationStatus: "NEEDS_REVIEW" });
    await db.userQuestionState.create({ data: { userId: user.id, questionId: q.id } });

    holder.currentUser = { id: user.id };

    // Reject.
    const rejected = await rejectReviewQuestion({ kind: "reject", questionId: q.id, reason: "Bad grammar" });
    expect(rejected.ok).toBe(true);
    const r1 = await db.recallQuestion.findUnique({ where: { id: q.id } });
    expect(r1?.verificationStatus).toBe("REJECTED");
    expect(r1?.verificationNote).toBe("Bad grammar");

    // Edit (revives it as VERIFIED).
    const edited = await editReviewQuestion({ kind: "edit", questionId: q.id, originalText: "Fixed question text?", correctAnswerIndex: 1 });
    expect(edited.ok).toBe(true);
    const r2 = await db.recallQuestion.findUnique({ where: { id: q.id } });
    expect(r2?.verificationStatus).toBe("VERIFIED");
    expect(r2?.originalText).toBe("Fixed question text?");
    expect(r2?.correctAnswerIndex).toBe(1);

    // Split a concatenated block into atomic questions.
    const splitQ = await seedQuestion(source.id, {
      text: "What is 2 + 2? Which river flows through Paris. Choose the correct option:",
      verificationStatus: "NEEDS_REVIEW",
    });
    await db.userQuestionState.create({ data: { userId: user.id, questionId: splitQ.id } });
    const split = await splitReviewQuestion(splitQ.id);
    expect(split.ok).toBe(true);
    if (!split.ok || !split.data) return;
    expect(split.data.created).toBeGreaterThanOrEqual(2);

    const frags = await db.recallQuestion.findMany({
      where: { verificationNote: { startsWith: "Split fragment" }, status: "ACTIVE" },
      include: { sources: true },
    });
    expect(frags.length).toBe(split.data.created);
    expect(frags.every((f) => f.status === "ACTIVE" && f.sources.length === 1)).toBe(true);
    const archived = await db.recallQuestion.findUnique({ where: { id: splitQ.id } });
    expect(archived?.status).toBe("ARCHIVED");
    // User states were copied to fragments.
    for (const f of frags) {
      const st = await db.userQuestionState.findUnique({ where: { userId_questionId: { userId: user.id, questionId: f.id } } });
      expect(st).not.toBeNull();
    }
  });

  it("resolveSourceConflict: authorized only; keeps twin or applies source answer", async () => {
    const user = await seedUser("a@test.dev");
    const other = await seedUser("c@test.dev");
    const source = await seedSource(user.id);

    const keepTwin = await seedQuestion(source.id, { text: "Conflict keep question?", correctAnswerIndex: 0 });
    const link1 = await db.questionSourceLink.findFirst({ where: { questionId: keepTwin.id } });
    await db.questionSourceLink.update({
      where: { id: link1!.id },
      data: {
        conflictStatus: "CONFLICT",
        conflictInfo: { sourceAnswerIndex: 2, existingAnswerIndex: 0, reason: "source answer conflicts with a verified question", createdAt: new Date() },
      },
    });
    // The import-time escalation moved the twin to NEEDS_REVIEW.
    await db.recallQuestion.update({
      where: { id: keepTwin.id },
      data: { verificationStatus: "NEEDS_REVIEW", verificationNote: "source answer conflicts with a verified question — review required." },
    });

    const takeSource = await seedQuestion(source.id, { text: "Conflict take question?", correctAnswerIndex: 0 });
    const link2 = await db.questionSourceLink.findFirst({ where: { questionId: takeSource.id } });
    await db.questionSourceLink.update({
      where: { id: link2!.id },
      data: {
        conflictStatus: "CONFLICT",
        conflictInfo: { sourceAnswerIndex: 3, existingAnswerIndex: 0, reason: "source answer conflicts with a verified question", createdAt: new Date() },
      },
    });

    // Unauthorized user cannot resolve.
    holder.currentUser = { id: other.id };
    const denied = await resolveSourceConflict({ linkId: link1!.id, acceptSourceAnswer: false });
    expect(denied.ok).toBe(false);

    // Authorized: keep the verified twin.
    holder.currentUser = { id: user.id };
    const kept = await resolveSourceConflict({ linkId: link1!.id, acceptSourceAnswer: false });
    expect(kept.ok).toBe(true);
    const q1 = await db.recallQuestion.findUnique({ where: { id: keepTwin.id } });
    expect(q1?.correctAnswerIndex).toBe(0);
    expect(q1?.verificationStatus).toBe("VERIFIED"); // restored — no dead-end NEEDS_REVIEW
    expect(q1?.verificationNote).toMatch(/kept the existing answer/i);
    const l1 = await db.questionSourceLink.findUnique({ where: { id: link1!.id } });
    expect(l1?.conflictStatus).toBe("RESOLVED");

    // Double resolution rejected.
    const again = await resolveSourceConflict({ linkId: link1!.id, acceptSourceAnswer: false });
    expect(again.ok).toBe(false);

    // Authorized: accept the source answer (Correction #2 escape hatch).
    const taken = await resolveSourceConflict({ linkId: link2!.id, acceptSourceAnswer: true });
    expect(taken.ok).toBe(true);
    const q2 = await db.recallQuestion.findUnique({ where: { id: takeSource.id } });
    expect(q2?.correctAnswerIndex).toBe(3);
  });

  it("getReviewQueues returns conflicts with provenance", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    const q = await seedQuestion(source.id);
    const link = await db.questionSourceLink.findFirst({ where: { questionId: q.id } });
    await db.questionSourceLink.update({
      where: { id: link!.id },
      data: {
        conflictStatus: "CONFLICT",
        conflictInfo: { sourceAnswerIndex: 1, existingAnswerIndex: 0, reason: "source answer conflicts with a verified question", createdAt: new Date() },
      },
    });

    holder.currentUser = { id: user.id };
    const queues = await getReviewQueues();
    expect(queues.ok).toBe(true);
    if (!queues.ok || !queues.data) return;
    const conflict = queues.data.conflicts.find((c) => c.questionId === q.id);
    expect(conflict).toBeDefined();
    expect(conflict!.sources[0].conflictStatus).toBe("CONFLICT");
    expect((conflict!.sources[0].conflictInfo as { sourceAnswerIndex: number }).sourceAnswerIndex).toBe(1);
  });
});