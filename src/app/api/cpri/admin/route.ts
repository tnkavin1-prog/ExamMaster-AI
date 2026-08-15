import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// GET /api/cpri/admin — full content tree for the admin content manager
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [modules, caCount] = await Promise.all([
    prisma.cPRIModule.findMany({
      orderBy: { order: "asc" },
      include: {
        topics: {
          orderBy: { order: "asc" },
          include: {
            knowledgePoints: {
              orderBy: { createdAt: "asc" },
              include: { questions: { orderBy: { updatedAt: "desc" } } },
            },
          },
        },
      },
    }),
    prisma.currentAffair.count({ where: { status: "ACTIVE" } }),
  ]);

  return NextResponse.json({
    modules,
    caCount,
  });
}