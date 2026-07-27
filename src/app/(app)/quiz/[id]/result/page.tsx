import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { QuizResult, type ResultQuestion } from "@/components/quiz/quiz-result";

export default async function QuizResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ attempt?: string }>;
}) {
  const { id } = await params;
  const { attempt: attemptId } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!attemptId) notFound();

  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: { answers: true },
  });
  if (!attempt || attempt.userId !== user.id || attempt.quizId !== id) notFound();

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: { questions: { orderBy: { createdAt: "asc" } } },
  });
  if (!quiz) notFound();

  const selectedByQuestion = new Map(attempt.answers.map((a) => [a.questionId, a.selectedIndex]));

  const questions: ResultQuestion[] = quiz.questions.map((q) => ({
    id: q.id,
    type: q.type,
    text: q.text,
    options: Array.isArray(q.options) ? (q.options as string[]) : [],
    correctIndex: q.correctIndex,
    selectedIndex: selectedByQuestion.get(q.id) ?? null,
    explanation: q.explanation,
    relatedConcept: q.relatedConcept,
    additionalFacts: q.additionalFacts,
    memoryTrick: q.memoryTrick,
    commonMistakes: q.commonMistakes,
  }));

  // XP earned: recompute the same formula used at submit for display.
  const xpEarned =
    attempt.correctCount * 10 + 25 + (attempt.correctCount === attempt.totalQuestions && attempt.totalQuestions > 0 ? 50 : 0);

  return (
    <QuizResult
      quizId={quiz.id}
      title={quiz.title}
      correct={attempt.correctCount}
      total={attempt.totalQuestions}
      accuracy={attempt.accuracy}
      xpEarned={xpEarned}
      questions={questions}
    />
  );
}
