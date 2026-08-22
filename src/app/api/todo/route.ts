import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// GET all todos for the authenticated user
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const todos = await prisma.todoItem.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: [
        { completed: "asc" }, // active first
        { priority: "desc" }, // HIGH > MEDIUM > LOW
        { dueDate: "asc" },   // earliest due date first
      ],
      include: {
        subject: true,
      },
    });

    return NextResponse.json({ todos });
  } catch (error) {
    console.error("[TODO_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

const createSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional().default("MEDIUM"),
  category: z.string().max(50).optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  subjectId: z.string().cuid().optional().nullable(),
});

// POST create a new todo
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const data = createSchema.parse(body);

    const todo = await prisma.todoItem.create({
      data: {
        userId: session.user.id,
        title: data.title,
        description: data.description,
        priority: data.priority,
        category: data.category,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        subjectId: data.subjectId,
      },
      include: {
        subject: true,
      },
    });

    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    console.error("[TODO_POST]", error);
    if (error instanceof z.ZodError) {
      return new NextResponse(error.errors[0]?.message || "Invalid input", { status: 400 });
    }
    return new NextResponse("Internal Error", { status: 500 });
  }
}
