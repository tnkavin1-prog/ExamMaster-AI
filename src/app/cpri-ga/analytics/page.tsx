import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { AnalyticsClient } from "@/components/cpri/analytics-client";

export const dynamic = "force-dynamic";

export default async function CpriAnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const [attempts, last30, masteries, revisionCards, caProgress, caTotal] = await Promise.all([
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id },
      include: {
        question: {
          include: { knowledgePoint: { include: { topic: { select: { name: true } } } } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 3000,
    }),
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id, createdAt: { gte: thirtyDaysAgo } },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true, isCorrect: true },
    }),
    prisma.userKnowledgePointMastery.findMany({ where: { userId: user.id } }),
    prisma.revisionCard.findMany({
      where: { userId: user.id },
      select: { totalReviews: true },
    }),
    prisma.currentAffairProgress.count({ where: { userId: user.id, isRead: true } }),
    prisma.currentAffair.count({ where: { status: "ACTIVE" } }),
  ]);

  const totalAttempts = attempts.length;
  const totalCorrect = attempts.filter((a) => a.isCorrect).length;
  const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  const avgResponseTime =
    attempts.length > 0
      ? attempts.reduce((s, a) => s + a.timeSpentSeconds, 0) / attempts.length
      : 0;

  const kpsLearned = masteries.length;
  const kpsMastered = masteries.filter((m) => m.masteryScore >= 85).length;
  const revisionCount = revisionCards.reduce((s, r) => s + r.totalReviews, 0);
  const masteryAvg =
    masteries.length > 0
      ? masteries.reduce((s, m) => s + m.masteryScore, 0) / masteries.length
      : 0;

  // Last 30 days grouped by day
  const dayMap = new Map<string, { attempted: number; correct: number }>();
  for (const a of last30) {
    const day = a.createdAt.toISOString().slice(0, 10);
    const cur = dayMap.get(day) ?? { attempted: 0, correct: 0 };
    cur.attempted++;
    if (a.isCorrect) cur.correct++;
    dayMap.set(day, cur);
  }
  const last30Data = [...dayMap.entries()].map(([date, v]) => ({ date, ...v }));

  // Difficulty accuracy
  const byDifficulty = new Map<string, { count: number; correct: number }>();
  for (const a of attempts) {
    const d = a.question.difficulty;
    const cur = byDifficulty.get(d) ?? { count: 0, correct: 0 };
    cur.count++;
    if (a.isCorrect) cur.correct++;
    byDifficulty.set(d, cur);
  }
  const difficultyAccuracy = [...byDifficulty.entries()].map(([d, v]) => ({
    difficulty: d,
    count: v.count,
    accuracy: v.count > 0 ? (v.correct / v.count) * 100 : 0,
  }));

  // Topic accuracy
  const byTopic = new Map<string, { name: string; count: number; correct: number }>();
  for (const a of attempts) {
    const t = a.question.knowledgePoint.topic;
    if (!t) continue;
    const cur = byTopic.get(t.name) ?? { name: t.name, count: 0, correct: 0 };
    cur.count++;
    if (a.isCorrect) cur.correct++;
    byTopic.set(t.name, cur);
  }
  const topicAccuracy = [...byTopic.values()].map((t) => ({
    name: t.name,
    attempts: t.count,
    accuracy: t.count > 0 ? (t.correct / t.count) * 100 : 0,
  }));

  // Mock scores (from MOCK-mode attempts, day grouped)
  const mockDayMap = new Map<string, { correct: number; total: number }>();
  for (const a of attempts.filter((x) => x.mode === "MOCK")) {
    const day = a.createdAt.toISOString().slice(0, 10);
    const cur = mockDayMap.get(day) ?? { correct: 0, total: 0 };
    cur.total++;
    if (a.isCorrect) cur.correct++;
    mockDayMap.set(day, cur);
  }
  const mockScores = [...mockDayMap.entries()].map(([date, v]) => ({
    date,
    score: v.correct,
    max: v.total,
  }));

  const data = {
    totalAttempts,
    totalCorrect,
    accuracy,
    avgResponseTime,
    kpsLearned,
    kpsMastered,
    revisionCount,
    masteryAvg,
    streak: user.currentStreak,
    last30: last30Data,
    difficultyAccuracy,
    topicAccuracy,
    mockScores,
    caCoverage: caTotal > 0 ? Math.round((caProgress / caTotal) * 100) : 0,
  };

  return (
    <div>
      <CpriHeader
        title="Progress Analytics"
        description="Attempts, accuracy, mastery, revision and mock performance."
        crumb="Analytics"
      />
      <AnalyticsClient data={data} />
      <p className="mt-4 text-xs text-muted-foreground">
        Current-affairs coverage: {data.caCoverage}% read.
      </p>
    </div>
  );
}