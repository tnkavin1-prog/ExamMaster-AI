import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateJSON, isGeminiEnabled } from "@/lib/ai/gemini";
import { createTestDb, type TestDb } from "@/lib/test/recall-db";
import { runVerificationPass } from "../verify";

vi.mock("@/lib/ai/gemini", () => ({
  isGeminiEnabled: vi.fn(() => true),
  generateJSON: vi.fn(),
}));

const mockGenerateJSON = vi.mocked(generateJSON);
const mockIsEnabled = vi.mocked(isGeminiEnabled);

interface SeedQuestion {
  originalText: string;
  options?: string[];
  correctAnswerIndex?: number | null;
  answerStatus?: string;
  explanation?: string | null;
  verificationStatus?: string;
}

async function seed(
  db: TestDb["prisma"],
  sourceId: string,
  questions: SeedQuestion[],
): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const created = await db.recallQuestion.create({
      data: {
        sourceFingerprint: `fp-${sourceId}-${i}`,
        originalText: q.originalText,
        normalizedText: q.originalText.toLowerCase(),
        options: q.options ?? [],
        correctAnswerIndex: q.correctAnswerIndex ?? null,
        answerStatus: q.answerStatus ?? "UNKNOWN",
        explanation: q.explanation ?? null,
        verificationStatus: q.verificationStatus ?? "NEEDS_VERIFICATION",
      },
    });
    ids.push(created.id);
    await db.questionSourceLink.create({
      data: { sourceId, questionId: created.id },
    });
  }
  return ids;
}

async function makeSource(db: TestDb["prisma"]): Promise<string> {
  const src = await db.questionSource.create({
    data: {
      userId: "u-test",
      name: "verify.pdf",
      filename: "verify.pdf",
      fileType: "application/pdf",
      cohortDay: 1,
      status: "COMPLETED",
    },
  });
  return src.id;
}

async function makeCluster(db: TestDb["prisma"], id: string): Promise<void> {
  await db.questionCluster.create({
    data: { id, canonicalName: `cluster ${id}` },
  });
}

describe("runVerificationPass", () => {
  let db: TestDb;
  let sourceId: string;

  beforeAll(async () => {
    db = await createTestDb();
    await db.prisma.user.create({
      data: { id: "u-test", email: "verify@example.com", name: "Verify" },
    });
  });

  afterAll(async () => {
    await db.cleanup();
  });

  beforeEach(async () => {
    mockGenerateJSON.mockReset();
    mockIsEnabled.mockReset();
    mockIsEnabled.mockReturnValue(true);
    sourceId = await makeSource(db.prisma);
  });

  it("resolves a question from the source answer without calling AI", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "What is the capital of France?",
        options: ["Paris", "London", "Berlin", "Madrid"],
        correctAnswerIndex: 0,
        answerStatus: "KNOWN",
      },
    ]);
    const result = await runVerificationPass(sourceId, db.prisma);
    expect(mockGenerateJSON).not.toHaveBeenCalled();
    const q = await db.prisma.recallQuestion.findUnique({ where: { id } });
    expect(q?.verificationStatus).toBe("VERIFIED");
    expect((q?.optionMeta as { source: string }).source).toBe("SOURCE");
    expect(result.outcomes[0]?.source).toBe("SOURCE");
  });

  it("reuses a verified twin's answer (BANK) without calling AI", async () => {
    const [twinId, qId] = await seed(db.prisma, sourceId, [
      {
        originalText: "Which city is the capital of France?",
        options: ["Paris", "London", "Berlin", "Madrid"],
        correctAnswerIndex: 0,
        answerStatus: "KNOWN",
        verificationStatus: "VERIFIED",
      },
      {
        originalText: "The capital of France is which city?",
        answerStatus: "UNKNOWN",
      },
    ]);
    await makeCluster(db.prisma, "cluster-1");
    await db.prisma.recallQuestion.update({
      where: { id: twinId },
      data: { clusterId: "cluster-1" },
    });
    await db.prisma.recallQuestion.update({
      where: { id: qId },
      data: { clusterId: "cluster-1" },
    });
    const result = await runVerificationPass(sourceId, db.prisma);
    expect(mockGenerateJSON).not.toHaveBeenCalled();
    const q = await db.prisma.recallQuestion.findUnique({ where: { id: qId } });
    expect(q?.verificationStatus).toBe("VERIFIED");
    expect(q?.correctAnswerIndex).toBe(0);
    expect((q?.optionMeta as { source: string }).source).toBe("BANK");
    expect(result.outcomes[0]?.source).toBe("BANK");
  });

  it("derives the answer from a decisive explanation", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "What is 2 + 2?",
        options: ["3", "4", "5", "6"],
        explanation: "The correct answer is (b) 4.",
      },
    ]);
    const result = await runVerificationPass(sourceId, db.prisma);
    expect(mockGenerateJSON).not.toHaveBeenCalled();
    const q = await db.prisma.recallQuestion.findUnique({ where: { id } });
    expect(q?.verificationStatus).toBe("VERIFIED");
    expect(q?.correctAnswerIndex).toBe(1);
    expect(result.outcomes[0]?.source).toBe("EXPLANATION");
  });

  it("accepts an AI answer with confidence >= 0.85", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "What is the largest planet?",
        options: ["Earth", "Jupiter", "Mars", "Venus"],
      },
    ]);
    mockGenerateJSON.mockResolvedValueOnce([
      { questionId: id, answerLetter: "B", confidence: 0.92, rationale: "Jupiter is largest" },
    ]);
    const result = await runVerificationPass(sourceId, db.prisma);
    const q = await db.prisma.recallQuestion.findUnique({ where: { id } });
    expect(q?.verificationStatus).toBe("VERIFIED");
    expect(q?.correctAnswerIndex).toBe(1);
    expect(result.outcomes[0]?.source).toBe("AI");
  });

  it("keeps NEEDS_VERIFICATION for AI confidence below 0.85", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "Who wrote Ramayana?",
        options: ["Valmiki", "Tulsidas", "Ved Vyasa", "Kalidasa"],
      },
    ]);
    mockGenerateJSON.mockResolvedValueOnce([
      { questionId: id, answerLetter: "A", confidence: 0.6, rationale: "uncertain" },
    ]);
    const result = await runVerificationPass(sourceId, db.prisma);
    const q = await db.prisma.recallQuestion.findUnique({ where: { id } });
    expect(q?.verificationStatus).toBe("NEEDS_VERIFICATION");
    expect(q?.correctAnswerIndex).toBeNull();
    expect(result.outcomes[0]?.note).toMatch(/threshold/i);
  });

  it("does not throw and keeps NEEDS_VERIFICATION when AI returns null", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "What is the capital of Japan?",
        options: ["Tokyo", "Osaka", "Kyoto", "Nagoya"],
      },
    ]);
    mockGenerateJSON.mockResolvedValueOnce(null);
    const result = await runVerificationPass(sourceId, db.prisma);
    const q = await db.prisma.recallQuestion.findUnique({ where: { id } });
    expect(q?.verificationStatus).toBe("NEEDS_VERIFICATION");
    expect(result.outcomes[0]?.note).toMatch(/batch skipped/i);
  });

  it("skips the batch on invalid AI JSON", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "What is the capital of Japan?",
        options: ["Tokyo", "Osaka", "Kyoto", "Nagoya"],
      },
    ]);
    mockGenerateJSON.mockResolvedValueOnce({ not: "an array" });
    await runVerificationPass(sourceId, db.prisma);
    const q = await db.prisma.recallQuestion.findUnique({ where: { id } });
    expect(q?.verificationStatus).toBe("NEEDS_VERIFICATION");
  });

  it("generates 4 validated options and persists optionMeta.source=GENERATED", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "Where is Lumbini located?",
        options: [],
        answerStatus: "UNKNOWN",
      },
    ]);
    mockGenerateJSON.mockResolvedValueOnce([
      {
        questionId: id,
        answerLetter: "A",
        confidence: 0.95,
        options: ["Nepal", "India", "Bhutan", "Sri Lanka"],
        rationale: "Lumbini is in Nepal",
      },
    ]);
    const result = await runVerificationPass(sourceId, db.prisma);
    const q = await db.prisma.recallQuestion.findUnique({ where: { id } });
    expect(q?.verificationStatus).toBe("VERIFIED");
    expect((q?.options as string[]).length).toBe(4);
    const meta = q?.optionMeta as { source: string; validated: boolean };
    expect(meta.source).toBe("GENERATED");
    expect(meta.validated).toBe(true);
    expect(result.outcomes[0]?.optionsGenerated).toBe(true);
  });

  it("skips already-validated questions on a re-run (no AI calls)", async () => {
    const [id] = await seed(db.prisma, sourceId, [
      {
        originalText: "What is the capital of Japan?",
        options: ["Tokyo", "Osaka", "Kyoto", "Nagoya"],
      },
    ]);
    mockGenerateJSON.mockResolvedValue([
      { questionId: id, answerLetter: "A", confidence: 0.95, rationale: "" },
    ]);
    await runVerificationPass(sourceId, db.prisma);
    expect(mockGenerateJSON).toHaveBeenCalledTimes(1);
    const second = await runVerificationPass(sourceId, db.prisma);
    expect(second.processed).toBe(0);
    expect(mockGenerateJSON).toHaveBeenCalledTimes(1);
  });

  it("flags NEEDS_REVIEW when the source answer conflicts with a verified twin", async () => {
    const [twinId, qId] = await seed(db.prisma, sourceId, [
      {
        originalText: "Who wrote Ramayana?",
        options: ["Valmiki", "Tulsidas", "Ved Vyasa", "Kalidasa"],
        correctAnswerIndex: 0,
        answerStatus: "KNOWN",
        verificationStatus: "VERIFIED",
      },
      {
        originalText: "Who wrote the Ramayana?",
        options: ["Valmiki", "Tulsidas", "Ved Vyasa", "Kalidasa"],
        correctAnswerIndex: 1,
        answerStatus: "KNOWN",
      },
    ]);
    await makeCluster(db.prisma, "cluster-2");
    await db.prisma.recallQuestion.update({
      where: { id: twinId },
      data: { clusterId: "cluster-2" },
    });
    await db.prisma.recallQuestion.update({
      where: { id: qId },
      data: { clusterId: "cluster-2" },
    });
    const result = await runVerificationPass(sourceId, db.prisma);
    expect(mockGenerateJSON).not.toHaveBeenCalled();
    const q = await db.prisma.recallQuestion.findUnique({ where: { id: qId } });
    expect(q?.verificationStatus).toBe("NEEDS_REVIEW");
    expect(q?.correctAnswerIndex).toBe(1); // original answer preserved
    const twin = await db.prisma.recallQuestion.findUnique({ where: { id: twinId } });
    expect(twin?.correctAnswerIndex).toBe(0); // twin untouched
    expect(result.outcomes[0]?.note).toMatch(/conflict/i);
  });

  it("flags NEEDS_REVIEW when the AI answer conflicts with a verified twin", async () => {
    const [twinId, qId] = await seed(db.prisma, sourceId, [
      {
        originalText: "Who wrote Ramayana?",
        options: ["Valmiki", "Tulsidas"],
        correctAnswerIndex: 0,
        answerStatus: "KNOWN",
        verificationStatus: "VERIFIED",
      },
      {
        originalText: "Who wrote the Ramayana?",
        options: ["Valmiki", "Tulsidas", "Ved Vyasa", "Kalidasa"],
        answerStatus: "UNKNOWN",
      },
    ]);
    await makeCluster(db.prisma, "cluster-3");
    await db.prisma.recallQuestion.update({
      where: { id: twinId },
      data: { clusterId: "cluster-3" },
    });
    await db.prisma.recallQuestion.update({
      where: { id: qId },
      data: { clusterId: "cluster-3" },
    });
    mockGenerateJSON.mockResolvedValueOnce([
      { questionId: qId, answerLetter: "B", confidence: 0.95, rationale: "" },
    ]);
    const result = await runVerificationPass(sourceId, db.prisma);
    const q = await db.prisma.recallQuestion.findUnique({ where: { id: qId } });
    expect(q?.verificationStatus).toBe("NEEDS_REVIEW");
    expect(q?.correctAnswerIndex).toBeNull();
    const twin = await db.prisma.recallQuestion.findUnique({ where: { id: twinId } });
    expect(twin?.correctAnswerIndex).toBe(0);
    expect(result.outcomes[0]?.note).toMatch(/conflict/i);
  });
});