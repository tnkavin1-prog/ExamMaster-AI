/**
 * Optional AI enrichment for imported questions (batch classification).
 *
 * Runs AFTER the core pipeline so the bank is always usable, even when
 * Gemini is down or unconfigured. Fails silently per batch: questions keep
 * their rule-based topic/tags/difficulty.
 */
import { z } from "zod";
import { isGeminiEnabled, generateJSON } from "@/lib/ai/gemini";
import { prisma } from "@/lib/prisma";

const BATCH_SIZE = 40;

const itemSchema = z.object({
  questionId: z.string().min(1),
  topic: z.string().nullable(),
  subtopic: z.string().nullable(),
  tags: z.array(z.string()).max(6),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  relevance: z.number().min(0).max(10),
});
const batchSchema = z.array(itemSchema);

function buildPrompt(questions: { id: string; text: string; options: string[] }[]): string {
  const payload = questions.map((q, i) => ({
    index: i,
    questionId: q.id,
    text: q.text,
    options: q.options,
  }));
  return `You are classifying GENERAL INTELLIGENCE & REASONING exam questions (SSC/CGL, RRB, Banking).
For every question return a JSON array with one object per input item:
{
  "questionId": "<id>",
  "topic": "<topic e.g. Syllogism, Coding-Decoding, Blood Relations, Series, Percentage, ...>",
  "subtopic": "<optional narrower topic or null>",
  "tags": ["<2-4 concise tags>"],
  "difficulty": "EASY|MEDIUM|HARD",
  "relevance": <0-10 how likely this appears in competitive exams>
}
Return ONLY the JSON array. Input:
${JSON.stringify(payload)}`;
}

export interface AiEnrichResult {
  enriched: number;
  failedBatches: number;
  skipped: boolean;
}

/**
 * Classify a source's questions in batches of 40 via Gemini. Always callable;
 * returns skipped=true when AI is unavailable.
 */
export async function analyzeSourceWithAI(sourceId: string): Promise<AiEnrichResult> {
  if (!isGeminiEnabled()) return { enriched: 0, failedBatches: 0, skipped: true };

  const source = await prisma.questionSource.findUnique({
    where: { id: sourceId },
    select: { id: true, uniqueCount: true, status: true },
  });
  if (!source) throw new Error("Source not found.");
  if (source.status === "PROCESSING" || source.status === "PENDING") {
    throw new Error("Source is still being processed.");
  }

  const questions = await prisma.recallQuestion.findMany({
    where: { sources: { some: { sourceId } } },
    select: { id: true, originalText: true, options: true, topic: true },
  });
  if (questions.length === 0) return { enriched: 0, failedBatches: 0, skipped: false };

  let enriched = 0;
  let failedBatches = 0;
  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const batch = questions.slice(i, i + BATCH_SIZE);
    try {
      const raw = await generateJSON<unknown>(
      buildPrompt(questions.slice(i, i + BATCH_SIZE).map((q) => ({
        id: q.id,
        text: q.originalText,
        options: (q.options as string[]) ?? [],
      }))),
      1,
    );
      const parsed = batchSchema.safeParse(raw);
      if (!parsed.success || parsed.data.length === 0) {
        failedBatches += 1;
        continue;
      }
      const byId = new Map(parsed.data.map((x) => [x.questionId, x]));
      for (const q of batch) {
        const meta = byId.get(q.id);
        if (!meta) continue;
        await prisma.recallQuestion.update({
          where: { id: q.id },
          data: {
            topic: meta.topic ?? q.topic,
            subtopic: meta.subtopic,
            tags: meta.tags,
            difficulty: meta.difficulty,
          },
        });
        enriched += 1;
      }
    } catch {
      failedBatches += 1;
    }
  }

  await prisma.questionSource.update({ where: { id: sourceId }, data: { analyzed: true } });
  return { enriched, failedBatches, skipped: false };
}