import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// GET /api/cpri/search?q=Article 21
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (!q || q.length < 2) return NextResponse.json({ results: [] });

  const contains = { contains: q };
  const [kps, questions, topics, cas] = await Promise.all([
    prisma.knowledgePoint.findMany({
      where: {
        status: { in: ["APPROVED", "PENDING_REVIEW"] },
        OR: [{ title: contains }, { coreFact: contains }],
      },
      take: 20,
      select: {
        id: true,
        title: true,
        coreFact: true,
        code: true,
        moduleId: true,
        topic: { select: { name: true } },
      },
    }),
    prisma.cPRIQuestion.findMany({
      where: {
        verificationStatus: { in: ["VERIFIED", "PENDING"] },
        OR: [{ text: contains }],
      },
      take: 20,
      select: {
        id: true,
        text: true,
        sourceType: true,
        knowledgePoint: { select: { id: true, title: true } },
      },
    }),
    prisma.cPRITopic.findMany({
      where: { name: contains },
      take: 10,
      select: { id: true, name: true, code: true, module: { select: { name: true } } },
    }),
    prisma.currentAffair.findMany({
      where: { status: "ACTIVE", OR: [{ title: contains }, { summary: contains }] },
      take: 10,
      select: { id: true, title: true, category: true, eventDate: true },
    }),
  ]);

  const bookmarkQuery = await prisma.bookmark.findMany({
    where: { userId: user.id, type: "CPRI_QUESTION" },
    select: { cpriQuestionId: true },
  });
  const bookmarkedIds = new Set(bookmarkQuery.map((b) => b.cpriQuestionId));

  return NextResponse.json({
    results: {
      knowledgePoints: kps,
      questions: questions.map((q) => ({
        ...q,
        bookmarked: bookmarkedIds.has(q.id),
      })),
      topics,
      currentAffairs: cas,
    },
  });
}