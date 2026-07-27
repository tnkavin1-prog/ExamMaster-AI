import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/** Export the signed-in user's data as a downloadable JSON file. */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;

  const [notes, vocabulary, quizzes] = await Promise.all([
    prisma.note.findMany({ where: { userId }, include: { extractedItems: true } }),
    prisma.vocabularyWord.findMany({ where: { userId } }),
    prisma.quiz.findMany({ where: { userId }, include: { questions: true } }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    notes,
    vocabulary,
    quizzes,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="exammaster-export.json"`,
    },
  });
}
