import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { BookmarksClient } from "@/components/cpri/bookmarks-client";

export const dynamic = "force-dynamic";

export default async function CpriBookmarksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id, type: { in: ["CPRI_QUESTION", "CPRI_FACT", "CPRI_CURRENT_AFFAIR"] } },
    orderBy: { createdAt: "desc" },
    include: {
      cpriQuestion: {
        select: {
          id: true,
          text: true,
          knowledgePoint: {
            select: {
              id: true,
              topic: { select: { name: true } },
              moduleId: true,
            },
          },
        },
      },
      currentAffair: { select: { id: true, title: true, category: true } },
    },
    take: 200,
  });

  const data = bookmarks.map((b) => ({
    id: b.id,
    type: b.type,
    category: b.note ?? "DEFAULT",
    createdAt: b.createdAt.toISOString(),
    question: b.cpriQuestion
      ? {
          id: b.cpriQuestion.id,
          text: b.cpriQuestion.text,
          topicName: b.cpriQuestion.knowledgePoint.topic?.name ?? null,
          moduleId: b.cpriQuestion.knowledgePoint.moduleId,
          knowledgePointId: b.cpriQuestion.knowledgePoint.id,
        }
      : null,
    currentAffair: b.currentAffair
      ? { id: b.currentAffair.id, title: b.currentAffair.title, category: b.currentAffair.category }
      : null,
  }));

  return (
    <div>
      <CpriHeader
        title="Bookmarks"
        description="Questions, facts and current affairs you saved, grouped by category."
        crumb="Bookmarks"
      />
      <BookmarksClient initialItems={data} />
    </div>
  );
}