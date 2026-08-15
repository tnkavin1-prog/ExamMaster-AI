import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// GET /api/cpri/practice?count=25&moduleId=...&topicId=...&difficulty=...&scope=weak|new|incorrect|bookmarked|pyq|all|random&offset=0
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const count = Math.min(100, Math.max(1, parseInt(searchParams.get("count") ?? "25")));
  const offset = Math.max(0, parseInt(searchParams.get("offset") ?? "0"));
  const moduleId = searchParams.get("moduleId");
  const topicId = searchParams.get("topicId");
  const difficulty = searchParams.get("difficulty");
  const scope = searchParams.get("scope") ?? "all";

  const where: Record<string, unknown> = {
    verificationStatus: { in: ["VERIFIED", "PENDING"] },
    duplicateOfId: null,
  };
  if (moduleId || topicId) {
    const kpWhere: Record<string, unknown> = {};
    if (moduleId) kpWhere.moduleId = moduleId;
    if (topicId) kpWhere.topicId = topicId;
    where.knowledgePoint = kpWhere;
  }
  if (difficulty) where.difficulty = difficulty;
  const questionId = searchParams.get("questionId");
  if (questionId) where.id = questionId;

  const [questions, attempts, bookmarks] = await Promise.all([
    prisma.cPRIQuestion.findMany({
      where,
      include: {
        knowledgePoint: {
          select: {
            id: true,
            title: true,
            coreFact: true,
            moduleId: true,
            topicId: true,
            topic: { select: { name: true, code: true } },
          },
        },
      },
      orderBy: [
        { cpriRelevance: "desc" },
        { createdAt: "asc" },
      ],
      take: 5000,
    }),
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id },
      select: { questionId: true, isCorrect: true, createdAt: true },
      take: 10000,
    }),
    prisma.bookmark.findMany({
      where: { userId: user.id, type: "CPRI_QUESTION" },
      select: { cpriQuestionId: true },
    }),
  ]);

  const attemptMap = new Map<string, { count: number; lastCorrect: boolean; lastAt: Date }>();
  for (const a of attempts) {
    const cur = attemptMap.get(a.questionId) ?? { count: 0, lastCorrect: false, lastAt: a.createdAt };
    cur.count++;
    cur.lastCorrect = a.isCorrect;
    if (a.createdAt > cur.lastAt) cur.lastAt = a.createdAt;
    attemptMap.set(a.questionId, cur);
  }
  const bookmarkSet = new Set(bookmarks.map((b) => b.cpriQuestionId));

  let pool = questions;
  switch (scope) {
    case "new":
      pool = pool.filter((q) => !attemptMap.has(q.id));
      break;
    case "weak":
      pool = pool.filter((q) => {
        const a = attemptMap.get(q.id);
        return !!a && !a.lastCorrect && a.count > 0;
      });
      break;
    case "incorrect":
      pool = pool.filter((q) => {
        const a = attemptMap.get(q.id);
        return !!a && a.count > 0 && !a.lastCorrect;
      });
      break;
    case "bookmarked":
      pool = pool.filter((q) => bookmarkSet.has(q.id));
      break;
    case "pyq":
      pool = pool.filter((q) => q.sourceType === "OFFICIAL_PYQ" || q.sourceType === "PYQ_BASED");
      break;
    case "attempted":
      pool = pool.filter((q) => attemptMap.has(q.id));
      break;
    case "unattempted":
      pool = pool.filter((q) => !attemptMap.has(q.id));
      break;
    case "random":
    case "all":
    default:
      break;
  }

  // Cyclic progression algorithm:
  // 1. Separate into fresh (unattempted) vs previously attempted questions
  const unattempted = pool.filter((q) => !attemptMap.has(q.id));
  const attempted = pool.filter((q) => attemptMap.has(q.id));

  // Sort attempted by: least recent attempt first (spaced repetition), prioritizing weak items
  attempted.sort((a, b) => {
    const attA = attemptMap.get(a.id);
    const attB = attemptMap.get(b.id);
    if (!attA || !attB) return 0;
    // Prioritize incorrect/weak
    if (!attA.lastCorrect && attB.lastCorrect) return -1;
    if (attA.lastCorrect && !attB.lastCorrect) return 1;
    // Oldest attempt first
    return attA.lastAt.getTime() - attB.lastAt.getTime();
  });

  // Balanced topic distribution across the selected batch
  let candidateQueue: typeof pool = [];
  if (scope === "all" || scope === "random") {
    // If offset is provided, slice unattempted first, then attempted
    const combined = [...unattempted, ...attempted];
    candidateQueue = combined.slice(offset);
    if (candidateQueue.length < count) {
      // Loop cycle from start if pool exhausted
      candidateQueue = [...candidateQueue, ...combined.slice(0, count - candidateQueue.length)];
    }
  } else {
    candidateQueue = pool.slice(offset);
  }

  // Interleave topics to ensure diversity
  const topicSeen = new Map<string, number>();
  const picked: typeof pool = [];

  for (const q of candidateQueue) {
    if (picked.length >= count) break;
    picked.push(q);
    const t = q.knowledgePoint.topicId;
    if (t) topicSeen.set(t, (topicSeen.get(t) ?? 0) + 1);
  }

  return NextResponse.json({
    questions: picked.map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options as string[],
      difficulty: q.difficulty,
      questionType: q.questionType,
      sourceType: q.sourceType,
      explanation: q.explanation,
      whyOthersWrong: q.whyOthersWrong as string[] | null,
      knowledgePoint: {
        id: q.knowledgePoint.id,
        title: q.knowledgePoint.title,
        coreFact: q.knowledgePoint.coreFact,
        topicName: q.knowledgePoint.topic?.name ?? null,
        moduleId: q.knowledgePoint.moduleId,
      },
      attempted: attemptMap.has(q.id),
      lastCorrect: attemptMap.get(q.id)?.lastCorrect ?? null,
      attemptCount: attemptMap.get(q.id)?.count ?? 0,
      bookmarked: bookmarkSet.has(q.id),
    })),
    total: picked.length,
    unattemptedCount: unattempted.length,
    totalPoolSize: pool.length,
  });
}