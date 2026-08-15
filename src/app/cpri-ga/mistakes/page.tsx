import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { MistakesClient } from "@/components/cpri/mistakes-client";

export const dynamic = "force-dynamic";

export default async function CpriMistakesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [attempts, masteryList] = await Promise.all([
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        question: {
          include: {
            knowledgePoint: {
              include: { topic: { select: { name: true } }, module: { select: { name: true } } },
            },
          },
        },
      },
    }),
    prisma.userKnowledgePointMastery.findMany({
      where: { userId: user.id },
      select: { knowledgePointId: true, masteryScore: true },
    }),
  ]);

  const masteryMap = new Map(masteryList.map((m) => [m.knowledgePointId, m.masteryScore]));

  // Group wrong attempts by question
  const byQuestion = new Map<
    string,
    {
      question: (typeof attempts)[number]["question"];
      wrongCount: number;
      correctCount: number;
      lastWrongAt: Date;
      latest: (typeof attempts)[number];
    }
  >();
  for (const a of attempts) {
    const key = a.questionId;
    const cur = byQuestion.get(key) ?? {
      question: a.question,
      wrongCount: 0,
      correctCount: 0,
      lastWrongAt: a.createdAt,
      latest: a,
    };
    if (a.isCorrect) cur.correctCount++;
    else {
      cur.wrongCount++;
      if (a.createdAt > cur.lastWrongAt) cur.lastWrongAt = a.createdAt;
      cur.latest = a;
    }
    byQuestion.set(key, cur);
  }

  const mistakes = [...byQuestion.values()]
    .filter((m) => m.wrongCount > 0)
    .sort((a, b) => b.wrongCount - a.wrongCount || +b.lastWrongAt - +a.lastWrongAt);

  const data = mistakes.map((m) => ({
    questionId: m.question.id,
    questionText: m.question.text,
    topicName: m.question.knowledgePoint.topic?.name ?? "General",
    moduleName: m.question.knowledgePoint.module.name,
    wrongCount: m.wrongCount,
    correctCount: m.correctCount,
    lastWrongAt: m.lastWrongAt.toISOString(),
    masteryScore: masteryMap.get(m.question.knowledgePointId) ?? 0,
    knowledgePointId: m.question.knowledgePointId,
    knowledgePointTitle: m.question.knowledgePoint.title,
  }));

  const unresolved = data.filter((d) => d.masteryScore < 70).length;
  const repeated = data.filter((d) => d.wrongCount >= 2).length;
  const recentlyCorrected = data.filter((d) => d.masteryScore >= 70).length;

  return (
    <div>
      <CpriHeader
        title="Wrong Answers"
        description="Your mistake pool. Questions stay here until you demonstrate repeated mastery."
        crumb="Mistakes"
      />
      <MistakesClient
        initialMistakes={data}
        stats={{ total: data.length, unresolved, repeated, recentlyCorrected }}
      />
      {data.length === 0 && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-10 text-center">
          <p className="text-lg font-semibold">No mistakes recorded</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Answer questions to build your mistake profile.
          </p>
          <Link href="/cpri-ga/practice" className="mt-4 inline-block text-sm text-primary hover:underline">
            Start practicing →
          </Link>
        </div>
      )}
    </div>
  );
}