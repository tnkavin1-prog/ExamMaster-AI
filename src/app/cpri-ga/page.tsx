import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { HomeClient, type HomeStats } from "@/components/cpri/home-client";

export const dynamic = "force-dynamic";

export default async function CpriGaHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const now = new Date();

  const [
    kpCount,
    masteredCount,
    masteryList,
    attemptCount,
    correctCount,
    dueToday,
    overdue,
    pendingRevisions,
    caUnread,
    revisionCards,
    weakRaw,
  ] = await Promise.all([
    prisma.knowledgePoint.count({ where: { status: { in: ["APPROVED", "PENDING_REVIEW"] } } }),
    prisma.userKnowledgePointMastery.count({ where: { userId: user.id, masteryScore: { gte: 85 } } }),
    prisma.userKnowledgePointMastery.findMany({
      where: { userId: user.id },
      select: { masteryScore: true },
    }),
    prisma.cPRIQuestionAttempt.count({ where: { userId: user.id } }),
    prisma.cPRIQuestionAttempt.count({ where: { userId: user.id, isCorrect: true } }),
    prisma.revisionCard.count({
      where: { userId: user.id, nextReviewAt: { lte: new Date(now.getTime() + 86400000) } },
    }),
    prisma.revisionCard.count({ where: { userId: user.id, nextReviewAt: { lt: now } } }),
    prisma.revisionCard.count({ where: { userId: user.id, nextReviewAt: { gte: now } } }),
    prisma.currentAffairProgress.count({ where: { userId: user.id, isRead: false } }),
    prisma.revisionCard.findMany({ where: { userId: user.id }, select: { totalReviews: true, correctReviews: true } }),
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { question: { include: { knowledgePoint: { include: { topic: { include: { module: true } } } } } } },
    }),
  ]);

  // Weak topics from recent wrong attempts
  const topicStats = new Map<string, { topicName: string; moduleName: string; attempts: number; correct: number }>();
  for (const a of weakRaw) {
    const topic = a.question.knowledgePoint.topic;
    if (!topic) continue;
    const cur = topicStats.get(topic.id) ?? {
      topicName: topic.name,
      moduleName: topic.module.name,
      attempts: 0,
      correct: 0,
    };
    cur.attempts++;
    if (a.isCorrect) cur.correct++;
    topicStats.set(topic.id, cur);
  }
  const weakTopics = [...topicStats.values()]
    .filter((t) => t.attempts >= 2 && t.correct / t.attempts < 0.6)
    .map((t) => ({
      topicId: "",
      topicName: t.topicName,
      moduleName: t.moduleName,
      accuracy: Math.round((t.correct / t.attempts) * 100),
      masteryScore: 0,
    }));

  // Recent scores (group by day from attempts)
  const attemptDays = new Map<string, { attempted: number; correct: number }>();
  for (const a of weakRaw) {
    const day = a.createdAt.toISOString().slice(0, 10);
    const cur = attemptDays.get(day) ?? { attempted: 0, correct: 0 };
    cur.attempted++;
    if (a.isCorrect) cur.correct++;
    attemptDays.set(day, cur);
  }
  const recentScores = [...attemptDays.entries()]
    .map(([date, v]) => ({ date, count: v.attempted, score: Math.round((v.correct / v.attempted) * 100) }))
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));

  const avgMastery =
    masteryList.length > 0
      ? masteryList.reduce((s, m) => s + m.masteryScore, 0) / masteryList.length
      : 0;
  const revisionTotal = revisionCards.reduce((s, r) => s + r.totalReviews, 0);
  const retention =
    revisionTotal > 0
      ? (revisionCards.reduce((s, r) => s + r.correctReviews, 0) / revisionTotal) * 100
      : 0;
  const accuracy = attemptCount > 0 ? Math.round((correctCount / attemptCount) * 100) : 0;
  const coverage = kpCount > 0 ? Math.min(100, (masteryList.length / kpCount) * 100) : 0;
  const caRead = await prisma.currentAffairProgress.count({ where: { userId: user.id, isRead: true } });
  const caTotal = await prisma.currentAffair.count({ where: { status: "ACTIVE" } });

  const readiness = Math.round(
    coverage * 0.2 +
      avgMastery * 0.2 +
      accuracy * 0.15 +
      retention * 0.15 +
      (1 - Math.min(1, weakTopics.length / Math.max(1, topicStats.size))) * 100 * 0.1 +
      (caTotal > 0 ? (caRead / caTotal) * 100 * 0.1 : 0) +
      50 * 0.05 +
      50 * 0.05
  );

  const stats: HomeStats = {
    readiness,
    readinessLabel:
      readiness >= 95 ? "Mastery" : readiness >= 85 ? "Exam Ready" : readiness >= 75 ? "Strong" : readiness >= 60 ? "Good" : readiness >= 40 ? "Developing" : "Foundation",
    streak: user.currentStreak,
    kpsLearned: masteryList.length,
    kpsMastered: masteredCount,
    questionsAttempted: attemptCount,
    questionsCorrect: correctCount,
    accuracy,
    dueToday,
    overdue,
    weakTopics: weakTopics.slice(0, 5),
    recentScores,
    pendingRevisions,
    caUnread: Math.max(0, caTotal - caRead),
  };

  return (
    <div>
      <CpriHeader
        title="CPRI Assistant Grade II — General Awareness"
        description="Personal training system: learn, recall, practice, revise, mock. Covers the 25-question GA section."
        crumb="Home"
      />
      <HomeClient stats={stats} />
    </div>
  );
}