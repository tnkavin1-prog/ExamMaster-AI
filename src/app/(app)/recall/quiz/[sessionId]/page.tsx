import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { QuizPlayer, type PlayerQuestion } from "@/components/recall/quiz-player";

export const metadata = {
  title: "Recall Session · Examverse",
};

export default async function RecallQuizPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { sessionId } = await params;

  const session = await prisma.recallQuizSession.findUnique({
    where: { id: sessionId },
    include: {
      questions: {
        include: {
          question: {
            include: {
              sources: { include: { source: { select: { name: true, cohortDay: true, subject: true } } } },
            },
          },
        },
        orderBy: { position: "asc" },
      },
    },
  });
  if (!session || session.userId !== user.id) redirect("/recall/learn");
  if (session.status === "COMPLETED") {
    return (
      <QuizPlayer
        sessionId={session.id}
        mode={session.mode}
        initialQuestions={[]}
        initialCompleted={{
          correctCount: session.correctCount,
          incorrectCount: session.incorrectCount,
          skippedCount: session.skippedCount,
          quizSize: session.quizSize,
        }}
      />
    );
  }

  const initialQuestions: PlayerQuestion[] = session.questions.map((sq) => {
    const first = sq.question.sources[0]?.source;
    return {
      id: sq.questionId,
      text: sq.question.originalText,
      options: (sq.question.options as string[]) ?? [],
      difficulty: sq.question.difficulty,
      topic: sq.question.topic,
      explanation: sq.question.explanation ?? null,
      answerStatus: sq.question.answerStatus,
      provenance: first
        ? `Day ${first.cohortDay} · ${first.subject ?? "Uncategorized"} · ${first.name}`
        : undefined,
    };
  });

  return (
    <QuizPlayer
      sessionId={session.id}
      mode={session.mode}
      initialQuestions={initialQuestions}
      initialAnswers={session.questions.map((sq) => ({
        questionId: sq.questionId,
        selectedIndex: sq.selectedIndex ?? null,
        isCorrect: sq.isCorrect ?? null,
        skipped: sq.skipped,
        answered: !!sq.answeredAt,
      }))}
    />
  );
}