import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { FlashcardClient } from "@/components/cpri/flashcard-client";

export const dynamic = "force-dynamic";

export default async function CpriRevisionPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  const mode = params.mode ?? "due";

  const now = new Date();
  const baseWhere: Record<string, unknown> = { userId: user.id };
  if (mode === "due") {
    baseWhere.nextReviewAt = { lte: new Date(now.getTime() + 86400000) };
  } else if (mode === "weak") {
    baseWhere.knowledgePoint = {
      userMastery: { some: { userId: user.id, masteryScore: { lt: 50 } } },
    };
  } else if (mode === "forgotten") {
    baseWhere.knowledgePoint = {
      userMastery: { some: { userId: user.id, forgettingRisk: { gt: 0.6 } } },
    };
  }

  const cards = await prisma.revisionCard.findMany({
    where: baseWhere as never,
    orderBy: { nextReviewAt: "asc" },
    take: 200,
    include: {
      knowledgePoint: {
        include: { topic: { select: { name: true } }, module: { select: { name: true } } },
      },
    },
  });

  const data = cards.map((c) => ({
    knowledgePointId: c.knowledgePointId,
    title: c.knowledgePoint.title,
    coreFact: c.knowledgePoint.coreFact,
    topicName: c.knowledgePoint.topic?.name ?? "General",
    moduleName: c.knowledgePoint.module.name,
    cpriRelevance: c.knowledgePoint.cpriRelevance,
    cardType: c.cardType,
    prompt: c.cardType === "QUESTION" ? "Recall this fact from your practice" : c.knowledgePoint.title,
  }));

  return (
    <div>
      <CpriHeader
        title="Active Recall"
        description="One fact at a time. Think of the answer, reveal, then rate yourself."
        crumb="Revision"
      />
      <FlashcardClient cards={data} mode={mode as "due" | "weak" | "forgotten" | "all"} />
    </div>
  );
}