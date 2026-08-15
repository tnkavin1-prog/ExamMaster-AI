/**
 * Recall engine — zod schemas shared by server actions and client calls.
 * (Recall 2.0: sessions are scope-aware; review actions are explicit.)
 */
import { z } from "zod";
import { RECALL_MODES } from "@/lib/reasoning-recall/config";

/** Canonical subjects + free-form labels. "ALL" = mixed scope. */
export const recallSubjectSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .default("ALL");

/** Start a recall session. `size` may go up to 100 (plan T9). */
export const recallSessionSchema = z.object({
  mode: z.enum(RECALL_MODES.map((m) => m.id) as [string, ...string[]]),
  size: z.number().int().min(1).max(100).optional(),
  sourceId: z.string().optional(),
  cutoffDay: z.number().int().min(1).max(9999).optional(),
  subject: recallSubjectSchema,
});

export const submitAnswerSchema = z.object({
  sessionId: z.string(),
  questionId: z.string(),
  selectedIndex: z.number().int().min(-1).max(9),
  responseTimeMs: z.number().int().min(0).max(3600000),
});

export const reviewQuerySchema = z.object({
  kind: z.enum(["due", "weak", "unseen", "recentlyWrong", "source"]),
  sourceId: z.string().optional(),
  count: z.number().int().min(1).max(100).default(25),
});

export const reviewAnswerSchema = z.object({
  questionId: z.string(),
  selectedIndex: z.number().int().min(-1).max(9),
  responseTimeMs: z.number().int().min(0).max(3600000),
});

/** Review-action payload: verify / regenerate / reject / split / edit. */
export const reviewActionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("verify"),
    questionId: z.string().min(1),
  }),
  z.object({
    kind: z.literal("regenerate"),
    questionId: z.string().min(1),
  }),
  z.object({
    kind: z.literal("reject"),
    questionId: z.string().min(1),
    reason: z.string().trim().max(500).optional(),
  }),
  z.object({
    kind: z.literal("split"),
    questionId: z.string().min(1),
  }),
  z.object({
    kind: z.literal("edit"),
    questionId: z.string().min(1),
    originalText: z.string().trim().min(1).max(4000).optional(),
    options: z.array(z.string().trim().min(1)).min(2).max(4).optional(),
    correctAnswerIndex: z.number().int().min(0).max(3).nullable().optional(),
    topic: z.string().trim().max(120).optional(),
    explanation: z.string().trim().max(2000).optional(),
  }),
]);

export type ReviewAction = z.infer<typeof reviewActionSchema>;

/** Resolve a source-answer conflict (authorized review only). */
export const conflictResolutionSchema = z.object({
  linkId: z.string().min(1),
  acceptSourceAnswer: z.boolean(),
});

/** Run the verification pass for one source (idempotent). */
export const verificationRunSchema = z.object({
  sourceId: z.string().min(1),
});