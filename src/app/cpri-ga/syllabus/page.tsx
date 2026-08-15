import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { SyllabusClient } from "@/components/cpri/syllabus-client";

export const dynamic = "force-dynamic";

export default async function CpriSyllabusPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [modules, masteries, attempts] = await Promise.all([
    prisma.cPRIModule.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      include: {
        topics: {
          where: { isActive: true },
          orderBy: { order: "asc" },
          include: { _count: { select: { knowledgePoints: { where: { status: { in: ["APPROVED", "PENDING_REVIEW"] } } } } } },
        },
        _count: { select: { knowledgePoints: { where: { status: { in: ["APPROVED", "PENDING_REVIEW"] } } } } },
      },
    }),
    prisma.userKnowledgePointMastery.findMany({
      where: { userId: user.id },
      select: { knowledgePointId: true, masteryScore: true, lastAttemptAt: true },
    }),
    prisma.cPRIQuestion.findMany({
      where: { verificationStatus: { in: ["VERIFIED", "PENDING"] }, duplicateOfId: null },
      select: { id: true, knowledgePointId: true },
    }),
  ]);

  const masteryByKp = new Map(masteries.map((m) => [m.knowledgePointId, m]));

  // Precise KP -> topic mapping for counts and mastery aggregation
  const kps = await prisma.knowledgePoint.findMany({
    where: { topicId: { in: modules.flatMap((m) => m.topics.map((t) => t.id)) } },
    select: { id: true, topicId: true },
  });
  const kpTopic = new Map(kps.map((k) => [k.id, k.topicId]));

  const questionCountByTopic = new Map<string, number>();
  for (const q of attempts) {
    const tId = kpTopic.get(q.knowledgePointId);
    if (tId) questionCountByTopic.set(tId, (questionCountByTopic.get(tId) ?? 0) + 1);
  }
  const questionCountByModule = new Map<string, number>();
  for (const q of attempts) {
    const mId = modules.find((m) => m.topics.some((t) => kpTopic.get(q.knowledgePointId) === t.id))?.id;
    if (mId) questionCountByModule.set(mId, (questionCountByModule.get(mId) ?? 0) + 1);
  }

  const modulesData = modules.map((m) => {
    const topicData = m.topics.map((t) => {
      const kpCount = t._count.knowledgePoints;
      return {
        id: t.id,
        code: t.code,
        name: t.name,
        kpCount,
        questionCount: questionCountByTopic.get(t.id) ?? 0,
        masteredCount: 0,
        lastRevised: null,
        masteryAvg: 0,
      };
    });
    return {
      id: m.id,
      code: m.code,
      name: m.name,
      description: m.description,
      icon: m.icon,
      color: m.color,
      kpCount: m._count.knowledgePoints,
      questionCount: questionCountByModule.get(m.id) ?? 0,
      masteredCount: 0,
      masteryAvg: 0,
      topics: topicData,
    };
  });

  // Precise mastery per topic via KP rows
  const topicAgg = new Map<string, { sum: number; n: number; mastered: number; last: string | null }>();
  for (const mRow of masteries) {
    const tId = kpTopic.get(mRow.knowledgePointId);
    if (!tId) continue;
    const cur = topicAgg.get(tId) ?? { sum: 0, n: 0, mastered: 0, last: null };
    cur.sum += mRow.masteryScore;
    cur.n++;
    if (mRow.masteryScore >= 85) cur.mastered++;
    if (mRow.lastAttemptAt && (!cur.last || mRow.lastAttemptAt.toISOString() > cur.last)) {
      cur.last = mRow.lastAttemptAt.toISOString();
    }
    topicAgg.set(tId, cur);
  }

  const finalModules = modulesData.map((m) => {
    let modMasterySum = 0;
    let modMasteryN = 0;
    let modMastered = 0;
    const topics = m.topics.map((t) => {
      const agg = topicAgg.get(t.id);
      const avg = agg && agg.n > 0 ? agg.sum / agg.n : 0;
      modMasterySum += agg?.sum ?? 0;
      modMasteryN += agg?.n ?? 0;
      modMastered += agg?.mastered ?? 0;
      return {
        ...t,
        masteredCount: agg?.mastered ?? 0,
        masteryAvg: avg,
        lastRevised: agg?.last ?? null,
      };
    });
    return {
      ...m,
      masteredCount: modMastered,
      masteryAvg: modMasteryN > 0 ? modMasterySum / modMasteryN : 0,
      topics,
    };
  });

  return (
    <div>
      <CpriHeader
        title="CPRI GA Syllabus"
        description="18 modules covering the full General Awareness syllabus for CPRI Assistant Grade II."
        crumb="Syllabus"
      />
      <SyllabusClient modules={finalModules} />
    </div>
  );
}