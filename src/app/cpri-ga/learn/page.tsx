import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { LearnClient } from "@/components/cpri/learn-client";

export const dynamic = "force-dynamic";

export default async function CpriLearnPage({
  searchParams,
}: {
  searchParams: Promise<{ moduleId?: string; topicId?: string; kpId?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const params = await searchParams;

  const where: Record<string, unknown> = {
    status: { in: ["APPROVED", "PENDING_REVIEW"] },
  };
  let topicName = "All topics";

  if (params.kpId) {
    where.id = params.kpId;
  } else if (params.topicId) {
    where.topicId = params.topicId;
    const topic = await prisma.cPRITopic.findUnique({ where: { id: params.topicId } });
    if (topic) topicName = topic.name;
  } else if (params.moduleId) {
    where.moduleId = params.moduleId;
    const module = await prisma.cPRIModule.findUnique({ where: { id: params.moduleId } });
    if (module) topicName = module.name;
  }

  const [kps, masteries, questionCounts] = await Promise.all([
    prisma.knowledgePoint.findMany({
      where,
      orderBy: [{ cpriRelevance: "desc" }, { createdAt: "asc" }],
      take: 30,
      include: { topic: { select: { name: true } } },
    }),
    prisma.userKnowledgePointMastery.findMany({
      where: { userId: user.id },
      select: { knowledgePointId: true, masteryScore: true, nextReviewAt: true },
    }),
    prisma.cPRIQuestion.groupBy({
      by: ["knowledgePointId"],
      where: { verificationStatus: { in: ["VERIFIED", "PENDING"] } },
      _count: true,
    }),
  ]);

  const masteryMap = new Map(masteries.map((m) => [m.knowledgePointId, m]));
  const countMap = new Map(questionCounts.map((c) => [c.knowledgePointId, c._count]));

  const data = kps.map((kp) => ({
    id: kp.id,
    code: kp.code,
    title: kp.title,
    coreFact: kp.coreFact,
    explanation: kp.explanation,
    relatedFacts: (kp.relatedFacts as string[] | null) ?? [],
    memoryHook: kp.memoryHook,
    examTrap: kp.examTrap,
    whyItMatters: kp.whyItMatters,
    difficulty: kp.difficulty,
    importance: kp.importance,
    cpriRelevance: kp.cpriRelevance,
    mastery: masteryMap.has(kp.id)
      ? {
          masteryScore: masteryMap.get(kp.id)!.masteryScore,
          nextReviewAt: masteryMap.get(kp.id)!.nextReviewAt.toISOString(),
        }
      : null,
    topicName: kp.topic?.name ?? topicName,
    moduleId: kp.moduleId,
    questionCount: countMap.get(kp.id) ?? 0,
  }));

  if (data.length === 0) {
    return (
      <div>
        <CpriHeader title="Learn" crumb="Learn" />
        <div className="rounded-2xl border border-white/10 bg-white/5 p-12 text-center">
          <p className="text-lg font-semibold">Content being prepared</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {params.topicId
              ? "This topic has no knowledge points yet."
              : "Select a topic from the syllabus to start learning."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <CpriHeader
        title="Learn"
        description={`Study mode for "${topicName}". Read each fact, then do active recall.`}
        crumb="Learn"
      />
      <LearnClient initialKps={data} topicName={topicName} />
    </div>
  );
}