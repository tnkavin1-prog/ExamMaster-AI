/**
 * Verification pass (Recall 2.0 Section 3): resolves answers + options for
 * NEEDS_VERIFICATION questions through the priority chain:
 *
 *   SOURCE → BANK (verified near-duplicate twin) → EXPLANATION → AI → none
 *
 * AI answers are trusted only at confidence >= AI_ANSWER_CONFIDENCE_THRESHOLD
 * and are always run through the deterministic validation gate. Conflicts
 * with a verified twin NEVER overwrite it (Correction #2) — the question is
 * marked NEEDS_REVIEW with provenance for an authorized reviewer.
 */
import { z } from "zod";
import type { Prisma, PrismaClient } from "@prisma/client";
import { generateJSON, isGeminiEnabled } from "@/lib/ai/gemini";
import { prisma as defaultPrisma } from "@/lib/prisma";
import {
  AI_ANSWER_CONFIDENCE_THRESHOLD,
  validateMcqOptions,
  type McqCandidate,
} from "./options-validation";
import { relateQuestions } from "./similarity";
import type { OptionMeta, VerificationStatus } from "./types";

export const VERIFICATION_BATCH_SIZE = 20;

/** Max number of AI batch calls in flight at once. */
export const AI_BATCH_CONCURRENCY = 3;

/**
 * Runs `fn` over `items` with a bounded pool of `concurrency` workers,
 * resolving in input order once all items complete.
 */
async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await fn(items[index]);
      }
    },
  );
  await Promise.all(workers);
  return results;
}

const LETTERS = ["A", "B", "C", "D"] as const;
type Letter = (typeof LETTERS)[number];

const aiItemSchema = z.object({
  questionId: z.string().min(1),
  answerLetter: z.enum(["A", "B", "C", "D"]),
  confidence: z.number().min(0).max(1),
  options: z.array(z.string()).min(4).max(4).optional(),
  rationale: z.string().optional(),
});
const aiBatchSchema = z.array(aiItemSchema);

export interface VerifyOutcome {
  questionId: string;
  status: VerificationStatus;
  source: "SOURCE" | "BANK" | "EXPLANATION" | "AI" | null;
  optionsGenerated: boolean;
  note?: string;
}

export interface VerifyPassResult {
  processed: number;
  outcomes: VerifyOutcome[];
}

interface VerifiableQuestion {
  id: string;
  originalText: string;
  normalizedText: string;
  options: string[];
  correctAnswerIndex: number | null;
  answerStatus: string;
  explanation: string | null;
  clusterId: string | null;
}

interface BankTwin {
  id: string;
  originalText: string;
  options: string[];
  correctAnswerIndex: number | null;
}

const letterToIndex = (letter: Letter): number => LETTERS.indexOf(letter);

function buildAiPrompt(batch: VerifiableQuestion[]): string {
  const payload = batch.map((q) => ({
    questionId: q.id,
    text: q.originalText,
    options: q.options.length >= 4 ? q.options : [],
    hasOptions: q.options.length >= 4,
    explanation: q.explanation ?? null,
  }));
  return `You are resolving answers for GENERAL INTELLIGENCE & REASONING exam questions.
For EVERY input item return exactly one object in a JSON array (same order):
{
  "questionId": "<id>",
  "answerLetter": "A|B|C|D",
  "confidence": <0.0-1.0 how certain you are>,
  "options": <REQUIRED ONLY when "hasOptions" is false: exactly 4 plausible options with the correct one in the right place — one correct + three same-category distractors>,
  "rationale": "<brief justification or empty string>"
}
Never invent answers you are unsure about; lower the confidence instead.
Return ONLY the JSON array. Input:
${JSON.stringify(payload)}`;
}

/** Finds a VERIFIED near-duplicate twin in the same cluster, if any. */
async function findBankTwin(
  db: PrismaClient,
  q: VerifiableQuestion,
): Promise<BankTwin | null> {
  if (!q.clusterId) return null;
  const twins = await db.recallQuestion.findMany({
    where: {
      clusterId: q.clusterId,
      id: { not: q.id },
      verificationStatus: "VERIFIED",
      answerStatus: "KNOWN",
      correctAnswerIndex: { not: null },
    },
    select: { id: true, originalText: true, options: true, correctAnswerIndex: true },
    take: 10,
  });
  for (const twin of twins) {
    if (relateQuestions(q.originalText, twin.originalText).isDuplicate) {
      return {
        id: twin.id,
        originalText: twin.originalText,
        options: (twin.options as string[]) ?? [],
        correctAnswerIndex: twin.correctAnswerIndex,
      };
    }
  }
  return null;
}

function meta(
  source: OptionMeta["source"],
  validated: boolean,
  extra: Partial<OptionMeta> = {},
): OptionMeta {
  return { source, validated, validatedAt: new Date().toISOString(), ...extra };
}

/**
 * Decides a single question's verification from local evidence only
 * (no AI). Returns null when no deterministic resolution is possible.
 */
function resolveDeterministically(
  q: VerifiableQuestion,
  twin: BankTwin | null,
): { status: VerificationStatus; source: VerifyOutcome["source"]; correctIndex: number; options: string[]; note: string } | null {
  const candidate: McqCandidate = {
    options: q.options,
    correctIndex: q.correctAnswerIndex,
    questionText: q.originalText,
    explanation: q.explanation,
  };

  // CONFLICT GUARD (Correction #2): a source answer that contradicts a
  // verified twin must never win silently — even when the source answer
  // itself validates. Only an authorized reviewer may resolve it.
  if (
    twin &&
    twin.correctAnswerIndex != null &&
    q.correctAnswerIndex != null &&
    q.correctAnswerIndex !== twin.correctAnswerIndex
  ) {
    return {
      status: "NEEDS_REVIEW",
      source: null,
      correctIndex: q.correctAnswerIndex,
      options: q.options,
      note: `answer conflicts with verified twin "${twin.id}"`,
    };
  }

  // SOURCE: a stated answer validated deterministically.
  if (q.correctAnswerIndex != null && q.options.length >= 2) {
    const r = validateMcqOptions(candidate);
    if (r.ok) {
      return {
        status: "VERIFIED",
        source: "SOURCE",
        correctIndex: r.correctIndex,
        options: r.options,
        note: "answer validated from source",
      };
    }
  }

  // BANK: reuse a verified twin's answer (never a conflicting one).
  if (twin && twin.correctAnswerIndex != null && twin.options.length >= 2) {
    const r = validateMcqOptions({
      options: twin.options,
      correctIndex: twin.correctAnswerIndex,
      questionText: q.originalText,
    });
    if (r.ok) {
      return {
        status: "VERIFIED",
        source: "BANK",
        correctIndex: r.correctIndex,
        options: r.options,
        note: `answer reused from verified twin "${twin.id}"`,
      };
    }
  }

  // EXPLANATION: a decisive explanation names exactly one option.
  if (q.explanation && q.options.length >= 2) {
    const r = validateMcqOptions({
      ...candidate,
      correctIndex: null,
      knownAnswerText: undefined,
    });
    if (r.ok) {
      return {
        status: "VERIFIED",
        source: "EXPLANATION",
        correctIndex: r.correctIndex,
        options: r.options,
        note: "answer derived from explanation",
      };
    }
  }

  return null;
}

async function applyOutcome(
  db: PrismaClient,
  q: VerifiableQuestion,
  outcome: {
    status: VerificationStatus;
    source: VerifyOutcome["source"];
    correctIndex: number | null;
    options: string[];
    optionMeta: OptionMeta;
    note?: string;
  },
): Promise<void> {
  await db.recallQuestion.update({
    where: { id: q.id },
    data: {
      verificationStatus: outcome.status,
      verificationUpdatedAt: new Date(),
      verificationNote: outcome.note ?? null,
      correctAnswerIndex: outcome.correctIndex,
      answerStatus: outcome.correctIndex != null ? "KNOWN" : q.answerStatus,
      options: outcome.options.length > 0 ? outcome.options : q.options,
      optionMeta: outcome.optionMeta as unknown as Prisma.InputJsonValue,
    },
  });
}

/**
 * Runs the verification pass for every NEEDS_VERIFICATION question linked
 * to the source. Idempotent: VERIFIED / NEEDS_REVIEW / validated questions
 * are skipped. Fails silently per batch (provider down, invalid JSON).
 */
export async function runVerificationPass(
  sourceId: string,
  db: PrismaClient = defaultPrisma,
): Promise<VerifyPassResult> {
  const source = await db.questionSource.findUnique({
    where: { id: sourceId },
    select: { id: true, status: true },
  });
  if (!source) throw new Error("Source not found.");
  if (source.status === "PENDING" || source.status === "PROCESSING") {
    throw new Error("Source is still being processed.");
  }

  const rows = await db.recallQuestion.findMany({
    where: {
      sources: { some: { sourceId } },
      verificationStatus: "NEEDS_VERIFICATION",
    },
    select: {
      id: true,
      originalText: true,
      normalizedText: true,
      options: true,
      correctAnswerIndex: true,
      answerStatus: true,
      explanation: true,
      clusterId: true,
      optionMeta: true,
    },
  });

  const questions: VerifiableQuestion[] = rows
    .filter((r) => {
      const meta = r.optionMeta as OptionMeta | null;
      return !(meta?.validated === true);
    })
    .map((r) => ({
      id: r.id,
      originalText: r.originalText,
      normalizedText: r.normalizedText,
      options: (r.options as string[]) ?? [],
      correctAnswerIndex: r.correctAnswerIndex,
      answerStatus: r.answerStatus,
      explanation: r.explanation,
      clusterId: r.clusterId,
    }));

  const outcomes: VerifyOutcome[] = [];
  let aiQueue: VerifiableQuestion[] = [];

  for (const q of questions) {
    const twin = await findBankTwin(db, q);
    const resolved = resolveDeterministically(q, twin);
    if (resolved && resolved.status === "VERIFIED") {
      await applyOutcome(db, q, {
        status: "VERIFIED",
        source: resolved.source,
        correctIndex: resolved.correctIndex,
        options: resolved.options,
        optionMeta: meta(
          resolved.source === "BANK" ? "BANK" : "SOURCE",
          true,
          { notes: resolved.note },
        ),
        note: resolved.note,
      });
      outcomes.push({
        questionId: q.id,
        status: "VERIFIED",
        source: resolved.source,
        optionsGenerated: false,
        note: resolved.note,
      });
      continue;
    }
    if (resolved && resolved.status === "NEEDS_REVIEW") {
      await applyOutcome(db, q, {
        status: "NEEDS_REVIEW",
        source: null,
        correctIndex: resolved.correctIndex,
        options: resolved.options,
        optionMeta: {
          source: "SOURCE",
          validated: false,
          notes: resolved.note,
        },
        note: resolved.note,
      });
      outcomes.push({
        questionId: q.id,
        status: "NEEDS_REVIEW",
        source: null,
        optionsGenerated: false,
        note: resolved.note,
      });
      continue;
    }
    aiQueue.push(q);
  }

  // AI phase: batches of 20, sent through a bounded concurrency pool so the
  // slow Gemini round-trips overlap. Per-batch tolerance, per-batch DB writes.
  if (aiQueue.length > 0 && isGeminiEnabled()) {
    const batches: VerifiableQuestion[][] = [];
    for (let i = 0; i < aiQueue.length; i += VERIFICATION_BATCH_SIZE) {
      batches.push(aiQueue.slice(i, i + VERIFICATION_BATCH_SIZE));
    }

    const results = await mapWithConcurrency(
      batches,
      AI_BATCH_CONCURRENCY,
      async (batch) => {
        let parsed: z.infer<typeof aiBatchSchema> | null = null;
        try {
          const raw = await generateJSON<unknown>(buildAiPrompt(batch), 1, undefined, true);
          const checked = aiBatchSchema.safeParse(raw);
          parsed = checked.success ? checked.data : null;
        } catch {
          parsed = null;
        }
        return { batch, parsed };
      },
    );

    for (const { batch, parsed } of results) {
      if (!parsed) {
        for (const q of batch) {
          outcomes.push({
            questionId: q.id,
            status: "NEEDS_VERIFICATION",
            source: null,
            optionsGenerated: false,
            note: "AI unavailable or invalid response — batch skipped",
          });
        }
        continue;
      }
      const byId = new Map(parsed.map((x) => [x.questionId, x]));
      const updates: Prisma.PrismaPromise<unknown>[] = [];
      for (const q of batch) {
        const ai = byId.get(q.id);
        if (!ai) {
          outcomes.push({
            questionId: q.id,
            status: "NEEDS_VERIFICATION",
            source: null,
            optionsGenerated: false,
            note: "no AI result for this question",
          });
          continue;
        }
        const aiOptions = ai.options ?? (q.options.length >= 4 ? q.options : []);
        const candidate: McqCandidate = {
          options: aiOptions,
          correctIndex: ai.answerLetter ? letterToIndex(ai.answerLetter) : null,
          questionText: q.originalText,
          explanation: q.explanation,
        };
        const check = validateMcqOptions(candidate);

        if (ai.confidence < AI_ANSWER_CONFIDENCE_THRESHOLD || !check.ok) {
          outcomes.push({
            questionId: q.id,
            status: "NEEDS_VERIFICATION",
            source: null,
            optionsGenerated: ai.options != null,
            note:
              ai.confidence < AI_ANSWER_CONFIDENCE_THRESHOLD
                ? `AI confidence ${ai.confidence} below threshold`
                : `AI candidate failed validation: ${check.ok ? "" : check.errors.join("; ")}`,
          });
          continue;
        }

        // Conflict guard: never overwrite a verified twin's answer.
        if (await twinConflict(db, q, check.correctIndex)) {
          updates.push(
            db.recallQuestion.update({
              where: { id: q.id },
              data: {
                verificationStatus: "NEEDS_REVIEW",
                verificationUpdatedAt: new Date(),
                verificationNote: "AI answer conflicts with a verified twin",
                optionMeta: {
                  source: "GENERATED",
                  validated: false,
                  notes: "answer conflicts with a verified twin",
                } as unknown as Prisma.InputJsonValue,
              },
            }),
          );
          outcomes.push({
            questionId: q.id,
            status: "NEEDS_REVIEW",
            source: "AI",
            optionsGenerated: ai.options != null,
            note: "AI answer conflicts with a verified twin",
          });
          continue;
        }

        const optionsGenerated = ai.options != null;
        updates.push(
          db.recallQuestion.update({
            where: { id: q.id },
            data: {
              verificationStatus: "VERIFIED",
              verificationUpdatedAt: new Date(),
              verificationNote: ai.rationale ?? null,
              correctAnswerIndex: check.correctIndex,
              answerStatus: "KNOWN",
              options: check.options,
              optionMeta: {
                source: "GENERATED",
                generatedAt: new Date().toISOString(),
                method: "gemini",
                confidence: ai.confidence,
                validated: true,
                validatedAt: new Date().toISOString(),
                notes: optionsGenerated ? "options generated by AI" : "answer resolved by AI",
              } as unknown as Prisma.InputJsonValue,
            },
          }),
        );
        outcomes.push({
          questionId: q.id,
          status: "VERIFIED",
          source: "AI",
          optionsGenerated,
          note: `AI confidence ${ai.confidence}`,
        });
      }
      if (updates.length > 0) {
        await db.$transaction(updates);
      }
    }
  }

  return { processed: questions.length, outcomes };
}

/** True when a verified twin's answer contradicts the proposed index. */
async function twinConflict(
  db: PrismaClient,
  q: VerifiableQuestion,
  proposedIndex: number,
): Promise<boolean> {
  if (!q.clusterId) return false;
  const twin = await findBankTwin(db, q);
  if (!twin) return false;
  return twin.correctAnswerIndex != null && twin.correctAnswerIndex !== proposedIndex;
}

/**
 * Verifies a single question in isolation (used by review actions after
 * edits and by split workflows).
 */
export async function verifySingleQuestion(
  questionId: string,
  db: PrismaClient = defaultPrisma,
): Promise<VerifyOutcome> {
  const q = await db.recallQuestion.findUnique({
    where: { id: questionId },
    select: {
      id: true,
      originalText: true,
      normalizedText: true,
      options: true,
      correctAnswerIndex: true,
      answerStatus: true,
      explanation: true,
      clusterId: true,
    },
  });
  if (!q) throw new Error("Question not found.");
  const verifiable: VerifiableQuestion = {
    id: q.id,
    originalText: q.originalText,
    normalizedText: q.normalizedText,
    options: (q.options as string[]) ?? [],
    correctAnswerIndex: q.correctAnswerIndex,
    answerStatus: q.answerStatus,
    explanation: q.explanation,
    clusterId: q.clusterId,
  };
  const twin = await findBankTwin(db, verifiable);
  const resolved = resolveDeterministically(verifiable, twin);
  if (resolved) {
    await applyOutcome(db, verifiable, {
      status: resolved.status,
      source: resolved.source,
      correctIndex: resolved.correctIndex,
      options: resolved.options,
      optionMeta: meta("SOURCE", resolved.status === "VERIFIED", { notes: resolved.note }),
      note: resolved.note,
    });
    return {
      questionId,
      status: resolved.status,
      source: resolved.source,
      optionsGenerated: false,
      note: resolved.note,
    };
  }
  return {
    questionId,
    status: "NEEDS_VERIFICATION",
    source: null,
    optionsGenerated: false,
    note: "no deterministic resolution",
  };
}