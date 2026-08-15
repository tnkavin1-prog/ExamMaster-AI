import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { CurrentAffairsClient } from "@/components/cpri/current-affairs-client";

export const dynamic = "force-dynamic";

export default async function CpriCurrentAffairsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [items, progress, bookmarks] = await Promise.all([
    prisma.currentAffair.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ cpriPriority: "desc" }, { eventDate: "desc" }],
      take: 300,
    }),
    prisma.currentAffairProgress.findMany({ where: { userId: user.id } }),
    prisma.bookmark.findMany({ where: { userId: user.id, type: "CPRI_CURRENT_AFFAIR" } }),
  ]);

  const progressMap = new Map(progress.map((p) => [p.currentAffairId, p.isRead]));
  const bookmarkSet = new Set(bookmarks.map((b) => b.currentAffairId));

  const data = items.map((ca) => ({
    id: ca.id,
    title: ca.title,
    eventDate: ca.eventDate.toISOString(),
    category: ca.category,
    summary: ca.summary,
    whyImportant: ca.whyImportant,
    examFacts: (ca.examFacts as string[] | null) ?? [],
    possibleMCQ: ca.possibleMCQ,
    cpriPriority: ca.cpriPriority,
    isRead: progressMap.get(ca.id) ?? false,
    bookmarked: bookmarkSet.has(ca.id),
  }));

  return (
    <div>
      <CpriHeader
        title="Current Affairs"
        description="Time-windowed current affairs with CPRI priority. Static GK stays separate."
        crumb="Current Affairs"
      />
      <CurrentAffairsClient initialItems={data} />
    </div>
  );
}