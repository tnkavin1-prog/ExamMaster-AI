import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { WeaknessClient } from "@/components/cpri/weakness-client";

export const dynamic = "force-dynamic";

export default async function CpriWeaknessPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [attempts, masteries] = await Promise.all([
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 3000,
      include: { question: { include: { knowledgePoint: { include: { topic: { include: { module: true } } } } } } },
    }),
    prisma.userKnowledgePointMastery.findMany({
      where: { userId: user.id },
      select: { knowledgePointId: true, masteryScore: true },
    }),
  ]);

  const kps = await prisma.knowledgePoint.findMany({
    where: { id: { in: masteries.map((m) => m.knowledgePointId) } },
    select: { id: true, topicId: true },
  });
  const kpTopic = new Map(kps.map((k) => [k.id, k.topicId]));
  const masteryByTopic = new Map<string, number[]>();
  for (const m of masteries) {
    const tId = kpTopic.get(m.knowledgePointId);
    if (!tId) continue;
    const arr = masteryByTopic.get(tId) ?? [];
    arr.push(m.masteryScore);
    masteryByTopic.set(tId, arr);
  }

  const byTopic = new Map<
    string,
    { topicId: string; topicName: string; moduleName: string; attempts: number; correct: number; lastAttemptAt: Date }
  >();
  for (const a of attempts) {
    const topic = a.question.knowledgePoint.topic;
    if (!topic) continue;
    const cur = byTopic.get(topic.id) ?? {
      topicId: topic.id,
      topicName: topic.name,
      moduleName: topic.module.name,
      attempts: 0,
      correct: 0,
      lastAttemptAt: a.createdAt,
    };
    cur.attempts++;
    if (a.isCorrect) cur.correct++;
    if (a.createdAt > cur.lastAttemptAt) cur.lastAttemptAt = a.createdAt;
    byTopic.set(topic.id, cur);
  }

  const data = [...byTopic.values()].map((t) => {
    const scores = masteryByTopic.get(t.topicId) ?? [];
    return {
      topicId: t.topicId,
      topicName: t.topicName,
      moduleName: t.moduleName,
      attempts: t.attempts,
      correct: t.correct,
      accuracy: Math.round((t.correct / t.attempts) * 100),
      masteryScore: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
      lastAttemptAt: t.lastAttemptAt.toISOString(),
    };
  });

  return (
    <div>
      <CpriHeader
        title="Weakness Center"
        description="Topic accuracy + mastery analysis with automatic recommendations."
        crumb="Weak Areas"
      />
      <WeaknessClient topics={data} />
    </div>
  );
}