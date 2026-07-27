"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { generateQuiz } from "@/lib/ai/quiz";
import { awardProgress } from "@/lib/gamification/xp";
import { generateQuizSchema, submitAttemptSchema } from "@/schemas/quiz";

type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

/** Generate a quiz from one or more notes and persist its questions. */
export async function generateQuizFromNotes(
  input: unknown
): Promise<ActionResult<{ quizId: string; count: number; mode: string }>> {
  const user = await requireUser();
  const parsed = generateQuizSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { subjectId, noteIds, count, difficulty, title } = parsed.data;

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return { ok: false, error: "Subject not found." };

  const notes = await prisma.note.findMany({
    where: { id: { in: noteIds }, userId: user.id },
  });
  if (notes.length === 0) return { ok: false, error: "No valid notes selected." };

  const combinedText = notes.map((n) => n.content).join("\n\n");
  const { mode, questions } = await generateQuiz(combinedText, count, difficulty);

  if (questions.length === 0) {
    return {
      ok: false,
      error: "Couldn't create questions from these notes. Try notes with more factual content, or add a Gemini key.",
    };
  }

  const quiz = await prisma.quiz.create({
    data: {
      userId: user.id,
      subjectId: subject.id,
      title: title?.trim() || `${subject.name} Quiz (${difficulty.toLowerCase()})`,
      difficulty,
      numQuestions: questions.length,
      sourceNoteIds: noteIds,
      questions: {
        create: questions.map((q) => ({
          userId: user.id,
          subjectId: subject.id,
          type: q.type,
          difficulty: q.difficulty,
          text: q.text,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          relatedConcept: q.relatedConcept,
          additionalFacts: q.additionalFacts,
          memoryTrick: q.memoryTrick,
          commonMistakes: q.commonMistakes,
        })),
      },
    },
  });

  revalidatePath("/quiz");
  return { ok: true, data: { quizId: quiz.id, count: questions.length, mode } };
}

/** Create a new attempt row when the user starts a quiz. */
export async function startAttempt(quizId: string): Promise<ActionResult<{ attemptId: string }>> {
  const user = await requireUser();
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId }, include: { _count: { select: { questions: true } } } });
  if (!quiz || quiz.userId !== user.id) return { ok: false, error: "Quiz not found." };

  const attempt = await prisma.quizAttempt.create({
    data: { userId: user.id, quizId, totalQuestions: quiz._count.questions },
  });
  return { ok: true, data: { attemptId: attempt.id } };
}

/** Score a submitted attempt, store per-question answers, award XP. */
export async function submitAttempt(
  input: unknown
): Promise<ActionResult<{ attemptId: string; correct: number; total: number; xpEarned: number }>> {
  const user = await requireUser();
  const parsed = submitAttemptSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { quizId, attemptId, answers, timeSpentSeconds } = parsed.data;

  const attempt = await prisma.quizAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.userId !== user.id || attempt.quizId !== quizId) {
    return { ok: false, error: "Attempt not found." };
  }
  if (attempt.completedAt) return { ok: false, error: "This attempt was already submitted." };

  const questions = await prisma.question.findMany({ where: { quizId } });
  const correctById = new Map(questions.map((q) => [q.id, q.correctIndex]));

  let correct = 0;
  const answerRows = answers
    .filter((a) => correctById.has(a.questionId))
    .map((a) => {
      const isCorrect = a.selectedIndex !== null && correctById.get(a.questionId) === a.selectedIndex;
      if (isCorrect) correct++;
      return {
        attemptId,
        questionId: a.questionId,
        selectedIndex: a.selectedIndex,
        isCorrect,
        timeSpentSeconds: a.timeSpentSeconds,
      };
    });

  const total = questions.length;
  const accuracy = total > 0 ? (correct / total) * 100 : 0;

  // XP: 10 per correct + 25 completion bonus + 50 perfect-score bonus.
  const xpEarned = correct * 10 + 25 + (correct === total && total > 0 ? 50 : 0);

  await prisma.$transaction([
    prisma.attemptAnswer.createMany({ data: answerRows }),
    prisma.quizAttempt.update({
      where: { id: attemptId },
      data: { correctCount: correct, accuracy, timeSpentSeconds, completedAt: new Date() },
    }),
  ]);

  await awardProgress({
    userId: user.id,
    xp: xpEarned,
    questionsAnswered: total,
    correctAnswers: correct,
    studySeconds: timeSpentSeconds,
  });

  revalidatePath("/quiz");
  revalidatePath("/dashboard");
  return { ok: true, data: { attemptId, correct, total, xpEarned } };
}

/** Delete a quiz and its questions/attempts. */
export async function deleteQuiz(quizId: string): Promise<ActionResult> {
  const user = await requireUser();
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
  if (!quiz || quiz.userId !== user.id) return { ok: false, error: "Quiz not found." };
  await prisma.quiz.delete({ where: { id: quizId } });
  revalidatePath("/quiz");
  return { ok: true };
}
