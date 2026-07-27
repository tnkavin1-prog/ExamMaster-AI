import { z } from "zod";
import { DIFFICULTIES } from "@/lib/ai/quiz";

export const generateQuizSchema = z.object({
  subjectId: z.string().min(1, "Choose a subject."),
  noteIds: z.array(z.string()).min(1, "Choose at least one note."),
  count: z.number().int().min(10).max(100),
  difficulty: z.enum(DIFFICULTIES),
  title: z.string().max(150).optional(),
});

export const submitAttemptSchema = z.object({
  quizId: z.string().min(1),
  attemptId: z.string().min(1),
  timeSpentSeconds: z.number().int().min(0).max(86400),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(0).max(3).nullable(),
        timeSpentSeconds: z.number().int().min(0).max(86400).default(0),
      })
    )
    .min(1),
});

export type GenerateQuizInput = z.infer<typeof generateQuizSchema>;
export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;
