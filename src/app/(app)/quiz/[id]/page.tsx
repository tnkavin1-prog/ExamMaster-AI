import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { QuizPlayer, type PlayerQuestion } from "@/components/quiz/quiz-player";

export default async function PlayQuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: { questions: { orderBy: { createdAt: "asc" } } },
  });
  if (!quiz || quiz.userId !== user.id) notFound();

  const questions: PlayerQuestion[] = quiz.questions.map((q) => ({
    id: q.id,
    type: q.type,
    text: q.text,
    options: Array.isArray(q.options) ? (q.options as string[]) : [],
  }));

  return (
    <QuizPlayer
      quizId={quiz.id}
      title={quiz.title}
      difficulty={quiz.difficulty}
      questions={questions}
    />
  );
}
