import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { writeFileSync, rmSync } from "fs";
import path from "path";
import { createTestDb, type TestDb } from "@/lib/test/recall-db";
import { processQuestionSource } from "../pipeline";
import { fingerprint, normalizeText } from "../normalize";

describe("test DB harness", () => {
  let db: TestDb;

  beforeAll(async () => {
    db = await createTestDb();
  });

  afterAll(async () => {
    await db.cleanup();
  });

  it("provisions a real database with the recall_2_0 schema", async () => {
    const user = await db.prisma.user.create({
      data: { email: "harness@example.com", name: "Harness" },
    });
    const source = await db.prisma.questionSource.create({
      data: {
        userId: user.id,
        name: "harness.pdf",
        filename: "harness.pdf",
        fileType: "application/pdf",
        cohortDay: 1,
        status: "COMPLETED",
      },
    });
    const question = await db.prisma.recallQuestion.create({
      data: {
        sourceFingerprint: "fp-harness-1",
        originalText: "What is 2 + 2?",
        normalizedText: "what is 2 + 2",
        options: ["3", "4", "5", "6"],
        correctAnswerIndex: 1,
        answerStatus: "KNOWN",
        verificationStatus: "VERIFIED",
        optionMeta: { source: "SOURCE", validated: true },
      },
    });
    await db.prisma.questionSourceLink.create({
      data: {
        sourceId: source.id,
        questionId: question.id,
      },
    });

    const read = await db.prisma.recallQuestion.findUnique({
      where: { id: question.id },
      include: { sources: true },
    });
    expect(read?.originalText).toBe("What is 2 + 2?");
    expect(read?.verificationStatus).toBe("VERIFIED");
    expect(read?.sources).toHaveLength(1);

    const cycle = await db.prisma.recallCycle.create({
      data: {
        userId: user.id,
        cycleNumber: 1,
        subject: "ALL",
        totalEligible: 1,
      },
    });
    const state = await db.prisma.userQuestionCycleState.create({
      data: {
        userId: user.id,
        questionId: question.id,
        subject: "ALL",
        cycleNumber: 1,
      },
    });
    expect(cycle.status).toBe("ACTIVE");
    expect(state.cycleNumber).toBe(1);
  });
});

describe("pipeline (Recall 2.0)", () => {
  let db: TestDb;
  let userId: string;
  const createdSources: string[] = [];

  beforeAll(async () => {
    db = await createTestDb();
    const user = await db.prisma.user.create({
      data: { email: "pipeline@example.com", name: "Pipeline" },
    });
    userId = user.id;
  });

  afterAll(async () => {
    const uploadRoot = path.join(process.cwd(), "uploads");
    for (const id of createdSources) {
      await db.prisma.questionSourceLink.deleteMany({ where: { sourceId: id } });
      const src = await db.prisma.questionSource.findUnique({ where: { id } });
      if (src?.storedFilePath) rmSync(src.storedFilePath, { force: true });
      await db.prisma.questionSource.delete({ where: { id: id } });
    }
    await db.cleanup();
  });

  afterEach(async () => {
    // Full bank reset so tests do not pollute each other's bank.
    await db.prisma.questionTagLink.deleteMany({});
    await db.prisma.questionSourceLink.deleteMany({});
    await db.prisma.userQuestionCycleState.deleteMany({});
    await db.prisma.userQuestionState.deleteMany({});
    await db.prisma.recallQuestion.deleteMany({});
    await db.prisma.questionCluster.deleteMany({});
    await db.prisma.questionTag.deleteMany({});
  });

  async function makeSource(
    filename: string,
    content: string,
    cohortDay = 1,
  ): Promise<string> {
    const uploadRoot = path.join(process.cwd(), "uploads");
    const filePath = path.join(uploadRoot, filename);
    writeFileSync(filePath, content, "utf8");
    const source = await db.prisma.questionSource.create({
      data: {
        userId,
        name: filename,
        filename,
        fileType: "TXT",
        cohortDay,
        status: "PENDING",
        storedFilePath: filePath,
      },
    });
    createdSources.push(source.id);
    return source.id;
  }

  it("splits a concatenated block into atomic questions", async () => {
    const sourceId = await makeSource(
      "concat.txt",
      "What is 2 + 2? Which city is the capital of France?",
    );
    const result = await processQuestionSource(sourceId, db.prisma);

    expect(result.status).toBe("COMPLETED");
    expect(result.uniqueCount).toBe(2);

    const questions = await db.prisma.recallQuestion.findMany({
      where: { sources: { some: { sourceId } } },
      include: { sources: true },
    });
    questions.sort(
      (a, b) =>
        (a.sources[0]?.positionInSource ?? 0) - (b.sources[0]?.positionInSource ?? 0),
    );
    expect(questions).toHaveLength(2);
    const texts = questions.map((q) => q.originalText).sort();
    expect(texts).toContain("What is 2 + 2?");
    expect(texts).toContain("Which city is the capital of France?");
  });

  it("is idempotent across repeated runs of the same source", async () => {
    const sourceId = await makeSource(
      "idem.txt",
      [
        "1. What is 2 + 2?",
        "(a) 3 (b) 4 (c) 5 (d) 6",
        "Answer: b",
        "",
        "2. What is the capital of Japan?",
        "(a) Tokyo (b) Osaka (c) Kyoto (d) Nagoya",
      ].join("\n"),
    );
    const first = await processQuestionSource(sourceId, db.prisma);
    const second = await processQuestionSource(sourceId, db.prisma);
    const third = await processQuestionSource(sourceId, db.prisma);

    expect(first.uniqueCount).toBe(2);
    expect(second.uniqueCount).toBe(0);
    expect(second.duplicateCount).toBe(0);
    expect(third.uniqueCount).toBe(second.uniqueCount);
    expect(third.duplicateCount).toBe(second.duplicateCount);

    const total = await db.prisma.recallQuestion.count({
      where: { sources: { some: { sourceId } } },
    });
    expect(total).toBe(2);
  });

  it("marks a conflicting source answer without overwriting the verified twin", async () => {
    const twinText = "Which city is the capital of France?";
    const verified = await db.prisma.recallQuestion.create({
      data: {
        sourceFingerprint: fingerprint(normalizeText(twinText)),
        originalText: twinText,
        normalizedText: normalizeText(twinText),
        options: ["Paris", "London", "Berlin", "Madrid"],
        correctAnswerIndex: 0,
        answerStatus: "KNOWN",
        verificationStatus: "VERIFIED",
        optionMeta: { source: "SOURCE", validated: true },
      },
    });

    const sourceId = await makeSource(
      "conflict.txt",
      [
        "1. Which city is the capital of France?",
        "(a) Paris (b) London (c) Berlin (d) Madrid",
        "Answer: b",
      ].join("\n"),
    );
    await processQuestionSource(sourceId, db.prisma);
    await processQuestionSource(sourceId, db.prisma);

    const link = await db.prisma.questionSourceLink.findUnique({
      where: {
        questionId_sourceId: { questionId: verified.id, sourceId },
      },
    });
    expect(link?.conflictStatus).toBe("CONFLICT");
    const info = link?.conflictInfo as {
      sourceAnswerIndex: number;
      existingAnswerIndex: number;
      reason: string;
      createdAt: string;
    };
    expect(info.sourceAnswerIndex).toBe(1);
    expect(info.existingAnswerIndex).toBe(0);
    expect(info.reason).toMatch(/conflict/i);

    const after = await db.prisma.recallQuestion.findUnique({
      where: { id: verified.id },
    });
    expect(after?.correctAnswerIndex).toBe(0);
    // Correction #2: the twin is never overwritten, but the conflict escalates
    // it out of the eligible pool until an authorized review resolves it.
    expect(after?.verificationStatus).toBe("NEEDS_REVIEW");
    expect(after?.verificationNote).toMatch(/review required/i);

    const src = await db.prisma.questionSource.findUnique({
      where: { id: sourceId },
    });
    expect(src?.conflictCount).toBe(1);
  });

  it("sets verificationStatus at create from the source answer", async () => {
    const sourceId = await makeSource(
      "backfill.txt",
      [
        "1. What is 2 + 2?",
        "(a) 3 (b) 4 (c) 5 (d) 6",
        "Answer: b",
        "",
        "2. What is the capital of Japan?",
        "(a) Tokyo (b) Osaka (c) Kyoto (d) Nagoya",
      ].join("\n"),
    );
    await processQuestionSource(sourceId, db.prisma);

    const questions = await db.prisma.recallQuestion.findMany({
      where: { sources: { some: { sourceId } } },
    });
    expect(questions).toHaveLength(2);
    const known = questions.find((q) => q.originalText.includes("2 + 2"));
    const unknown = questions.find((q) => q.originalText.includes("Japan"));
    expect(known?.answerStatus).toBe("KNOWN");
    expect(known?.verificationStatus).toBe("VERIFIED");
    expect((known?.optionMeta as { source: string }).source).toBe("SOURCE");
    expect(unknown?.answerStatus).toBe("UNKNOWN");
    expect(unknown?.verificationStatus).toBe("VERIFIED");
  });

  it("flags LOW-confidence fragments as NEEDS_REVIEW", async () => {
    const sourceId = await makeSource(
      "lowconf.txt",
      "What is 2 + 2? Which river flows through Paris. Choose the correct option:",
    );
    await processQuestionSource(sourceId, db.prisma);

    const questions = await db.prisma.recallQuestion.findMany({
      where: { sources: { some: { sourceId } } },
    });
    expect(questions).toHaveLength(2);
    for (const q of questions) {
      expect(q.verificationStatus).toBe("NEEDS_REVIEW");
      expect(q.verificationNote).toMatch(/ambiguous|review/i);
    }
  });

  it("auto-verifies questions upon import", async () => {
    const sourceId = await makeSource(
      "short-options.txt",
      [
        "1. What is the capital of France?",
        "(a) Paris (b) London",
        "Answer: a",
      ].join("\n"),
    );
    await processQuestionSource(sourceId, db.prisma);

    const questions = await db.prisma.recallQuestion.findMany({
      where: { sources: { some: { sourceId } } },
    });
    expect(questions).toHaveLength(1);
    const q = questions[0];
    expect(q.answerStatus).toBe("KNOWN");
    expect(q.verificationStatus).toBe("VERIFIED");
  });
});
