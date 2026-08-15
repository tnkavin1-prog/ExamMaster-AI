/**
 * Recall 2.0 — stats/dashboard integration tests (cycle progress shape,
 * due/overdue split, importance/verification counts, day + subject coverage,
 * cross-user cluster scoping).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/lib/test/recall-db";
import { normalizeText, fingerprint } from "@/lib/reasoning-recall/normalize";
import { getRecallDashboard, getRecallAnalytics } from "@/lib/reasoning-recall/stats";
import type { PrismaClient } from "@prisma/client";

let db: PrismaClient;

beforeAll(async () => {
  const testDb = await createTestDb();
  db = testDb.prisma;
});

afterAll(async () => {
  await db.$disconnect().catch(() => undefined);
});

beforeEach(async () => {
  await db.recallQuestion.deleteMany();
  await db.user.deleteMany();
});

async function seedUser(email: string) {
  return db.user.create({ data: { email, name: email.split("@")[0] } });
}

async function seedSource(userId: string, over: { name?: string; day?: number; subject?: string | null } = {}) {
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
    importanceScore?: number;
  } = {},
) {
  const text = over.text ?? "What is the capital of France?";
  const normalized = normalizeText(text);
  return db.recallQuestion.create({
    data: {
      sourceFingerprint: fingerprint(normalized),
      originalText: text,
      normalizedText: normalized,
      options: ["Paris", "London", "Rome", "Berlin"],
      correctAnswerIndex: 0,
      answerStatus: "KNOWN",
      verificationStatus: over.verificationStatus ?? "VERIFIED",
      importanceScore: over.importanceScore ?? 20,
      sources: { create: { sourceId, positionInSource: 0 } },
    },
  });
}

describe("getRecallDashboard (Recall 2.0)", () => {
  it("exposes the cycle progress shape (cycleNumber, totalEligible, seenCount, remaining, pct, status)", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    await seedQuestion(source.id, { text: "Cycle question alpha?" });
    await seedQuestion(source.id, { text: "Cycle question beta?" });
    await seedQuestion(source.id, { text: "Cycle question gamma?" });
    const qs = await db.recallQuestion.findMany({ where: { originalText: { in: ["Cycle question alpha?", "Cycle question beta?", "Cycle question gamma?"] } } });
    for (const q of qs.slice(0, 2)) {
      await db.userQuestionCycleState.create({ data: { userId: user.id, questionId: q.id, subject: "ALL", cycleNumber: 1, lastCycleSeenAt: new Date() } });
    }
    await db.recallCycle.create({
      data: { userId: user.id, subject: "ALL", cycleNumber: 1, totalEligible: 3, seenCount: 2, status: "ACTIVE" },
    });

    const dash = await getRecallDashboard(user.id, db);
    expect(dash.cycle).toEqual({
      cycleNumber: 1,
      subject: "ALL",
      totalEligible: 3,
      seenCount: 2,
      remaining: 1,
      pct: 66.7,
      status: "ACTIVE",
    });
    expect(dash.cycle).not.toBeNull();
  });

  it("returns null cycle when none exists yet", async () => {
    const user = await seedUser("a@test.dev");
    const dash = await getRecallDashboard(user.id, db);
    expect(dash.cycle).toBeNull();
  });

  it("splits due/overdue and counts important (>=70), needsReview and needsVerification", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    const now = new Date();
    const overdueQ = await seedQuestion(source.id, { text: "Overdue question?", importanceScore: 75 });
    const dueQ = await seedQuestion(source.id, { text: "Due question?" });
    const masteredQ = await seedQuestion(source.id, { text: "Mastered question?" });
    const reviewQ = await seedQuestion(source.id, { text: "Needs review?", verificationStatus: "NEEDS_REVIEW" });
    const verifyQ = await seedQuestion(source.id, { text: "Needs verify?", verificationStatus: "NEEDS_VERIFICATION" });

    await db.userQuestionState.create({
      data: {
        userId: user.id, questionId: overdueQ.id, timesSeen: 3, timesCorrect: 3,
        nextDueAt: new Date(now.getTime() - 5 * 86400000), currentIntervalDays: 3,
      },
    });
    await db.userQuestionState.create({
      data: {
        userId: user.id, questionId: dueQ.id, timesSeen: 1, timesCorrect: 0, timesIncorrect: 1,
        nextDueAt: new Date(now.getTime() - 3600000), currentIntervalDays: 1,
      },
    });
    await db.userQuestionState.create({
      data: {
        userId: user.id, questionId: masteredQ.id, timesSeen: 5, timesCorrect: 5,
        nextDueAt: new Date(now.getTime() + 30 * 86400000), currentIntervalDays: 30,
      },
    });

    const dash = await getRecallDashboard(user.id, db);
    expect(dash.bank.overdue).toBe(1);
    expect(dash.bank.due).toBe(1);
    expect(dash.bank.important).toBe(1);
    expect(dash.bank.needsReview).toBe(1);
    expect(dash.bank.needsVerification).toBe(1);
    expect(dash.bank.weak).toBe(1); // dueQ answered wrong once
    expect(dash.bank.mastered).toBe(1);
    expect(dash.bank.unseen).toBe(2); // review + verify questions never seen
    expect(dash.bank.total).toBe(5);
  });

  it("builds day coverage with cumulative imported/verified/recalled", async () => {
    const user = await seedUser("a@test.dev");
    const source1 = await seedSource(user.id, { day: 1 });
    const source5 = await seedSource(user.id, { day: 5 });
    const q1 = await seedQuestion(source1.id, { text: "Day1 a?" });
    const q2 = await seedQuestion(source1.id, { text: "Day1 b?", verificationStatus: "NEEDS_VERIFICATION" });
    const q3 = await seedQuestion(source5.id, { text: "Day5 a?" });
    await db.userQuestionState.create({
      data: {
        userId: user.id, questionId: q1.id, timesSeen: 1, timesCorrect: 1,
        nextDueAt: new Date(Date.now() + 86400000), currentIntervalDays: 1,
      },
    });

    const dash = await getRecallDashboard(user.id, db);
    expect(dash.dayCoverage).toHaveLength(2);
    const d1 = dash.dayCoverage[0];
    expect(d1.cohortDay).toBe(1);
    expect(d1.imported).toBe(2);
    expect(d1.verified).toBe(1); // q2 not verified
    expect(d1.recalled).toBe(1); // only q1 seen
    expect(d1.cumulativeImported).toBe(2);
    expect(d1.cumulativeVerified).toBe(1);
    expect(d1.cumulativeRecalled).toBe(1);

    const d5 = dash.dayCoverage[1];
    expect(d5.cohortDay).toBe(5);
    expect(d5.imported).toBe(1);
    expect(d5.cumulativeImported).toBe(3);
    expect(d5.cumulativeVerified).toBe(2);
    expect(d5.cumulativeRecalled).toBe(1);
  });

  it("builds subject coverage including Uncategorized", async () => {
    const user = await seedUser("a@test.dev");
    const srcR = await seedSource(user.id, { subject: "Reasoning" });
    const srcH = await seedSource(user.id, { subject: "History" });
    const srcNull = await seedSource(user.id, { subject: null });
    await seedQuestion(srcR.id, { text: "Reasoning q?" });
    await seedQuestion(srcH.id, { text: "History q?" });
    await seedQuestion(srcNull.id, { text: "No subject q?" });

    const dash = await getRecallDashboard(user.id, db);
    const bySubject = new Map(dash.subjectCoverage.map((s) => [s.subject, s]));
    expect(bySubject.get("Reasoning")?.total).toBe(1);
    expect(bySubject.get("History")?.total).toBe(1);
    expect(bySubject.get("Uncategorized")?.total).toBe(1);
    expect(bySubject.get("Reasoning")?.verified).toBe(1);
  });

  it("scopes cluster counts to the user's own bank (cross-user fix)", async () => {
    const a = await seedUser("a@test.dev");
    const b = await seedUser("b@test.dev");
    const sourceA = await seedSource(a.id);
    const sourceB = await seedSource(b.id);
    const qA = await seedQuestion(sourceA.id, { text: "A's question?" });
    const qB = await seedQuestion(sourceB.id, { text: "B's question?" });
    await db.questionCluster.create({
      data: { canonicalName: "A's cluster", questions: { connect: { id: qA.id } } },
    });
    await db.questionCluster.create({
      data: { canonicalName: "B's cluster", questions: { connect: { id: qB.id } } },
    });

    const dashA = await getRecallDashboard(a.id, db);
    const dashB = await getRecallDashboard(b.id, db);
    expect(dashA.concepts.available).toBe(1);
    expect(dashB.concepts.available).toBe(1);
  });
});

describe("getRecallAnalytics (Recall 2.0)", () => {
  it("returns verification + importance counts and bounded event window", async () => {
    const user = await seedUser("a@test.dev");
    const source = await seedSource(user.id);
    const q = await seedQuestion(source.id, { text: "Analytics question?", importanceScore: 80 });
    await seedQuestion(source.id, { text: "Needs verify?", verificationStatus: "NEEDS_VERIFICATION" });
    await db.questionRecallEvent.create({
      data: {
        userId: user.id, questionId: q.id, presentedAt: new Date(), answeredAt: new Date(),
        isCorrect: true, skipped: false, selectedIndex: 0, responseTimeMs: 500,
      },
    });
    await db.questionRecallEvent.create({
      data: {
        userId: user.id, questionId: q.id,
        presentedAt: new Date(Date.now() - 200 * 86400000), answeredAt: new Date(Date.now() - 200 * 86400000),
        isCorrect: false, skipped: false, selectedIndex: 1, responseTimeMs: 300,
      },
    });

    const analytics = await getRecallAnalytics(user.id, db);
    expect(analytics.important).toBe(1);
    expect(analytics.needsVerification).toBe(1);
    expect(analytics.totalQuestions).toBe(2);
    expect(analytics.totalEvents).toBe(1); // old event outside the 90-day window
    expect(analytics.accuracy).toBe(100);
    expect(analytics.avgResponseTimeMs).toBe(500);
  });
});