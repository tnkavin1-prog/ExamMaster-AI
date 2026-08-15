import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { KnowledgeMapClient } from "@/components/cpri/knowledge-map-client";

export const dynamic = "force-dynamic";

export default async function CpriKnowledgeMapPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [modules, masteries] = await Promise.all([
    prisma.cPRIModule.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      include: {
        topics: {
          where: { isActive: true },
          orderBy: { order: "asc" },
          include: {
            _count: {
              select: { knowledgePoints: { where: { status: { in: ["APPROVED", "PENDING_REVIEW"] } } } },
            },
          },
        },
      },
    }),
    prisma.userKnowledgePointMastery.findMany({ where: { userId: user.id } }),
  ]);

  const kps = await prisma.knowledgePoint.findMany({
    where: { topicId: { in: modules.flatMap((m) => m.topics.map((t) => t.id)) } },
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

  const data = modules.map((m) => {
    const topics = m.topics.map((t) => {
      const scores = masteryByTopic.get(t.id) ?? [];
      return {
        id: t.id,
        name: t.name,
        masteryAvg: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
        kpCount: t._count.knowledgePoints,
      };
    });
    const allScores = topics.flatMap((t) => masteryByTopic.get(t.id) ?? []);
    return {
      id: m.id,
      code: m.code,
      name: m.name,
      masteryAvg: allScores.length ? allScores.reduce((a, b) => a + b, 0) / allScores.length : 0,
      color: m.color,
      topics,
    };
  });

  return (
    <div>
      <CpriHeader
        title="Knowledge Map"
        description="Visual progress across all modules. Click any node to enter it."
        crumb="Knowledge Map"
      />
      <KnowledgeMapClient modules={data} />
    </div>
  );
}