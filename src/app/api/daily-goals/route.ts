import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// Fetch today's subjects and progress
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get the date from query params (e.g., YYYY-MM-DD), default to today in UTC
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get("date");
    let date = new Date();
    if (dateStr) {
      date = new Date(dateStr);
    } else {
      date.setUTCHours(0, 0, 0, 0);
    }

    const subjects = await prisma.subject.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    const progress = await prisma.dailySubjectProgress.findMany({
      where: {
        userId: session.user.id,
        date: date,
      },
    });

    return NextResponse.json({ subjects, progress });
  } catch (error) {
    console.error("[DAILY_GOALS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

const toggleSchema = z.object({
  subjectId: z.string(),
  date: z.string(), // YYYY-MM-DD or ISO string
  completed: z.boolean(),
});

// Toggle a subject's progress for a specific day
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { subjectId, date: dateStr, completed } = toggleSchema.parse(body);
    
    const date = new Date(dateStr);

    const progress = await prisma.dailySubjectProgress.upsert({
      where: {
        userId_subjectId_date: {
          userId: session.user.id,
          subjectId,
          date,
        },
      },
      update: {
        completed,
      },
      create: {
        userId: session.user.id,
        subjectId,
        date,
        completed,
      },
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error("[DAILY_GOALS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
