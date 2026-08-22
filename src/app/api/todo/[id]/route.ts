import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// PATCH update todo (partial update)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    // Verify the todo belongs to the user
    const existingTodo = await prisma.todoItem.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingTodo) {
      return new NextResponse("Todo not found", { status: 404 });
    }

    const patchSchema = z.object({
      completed: z.boolean().optional(),
      title: z.string().min(1).max(200).optional(),
      description: z.string().max(500).optional().nullable(),
      priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
      category: z.string().max(50).optional().nullable(),
      dueDate: z.string().datetime().optional().nullable(),
      subjectId: z.string().cuid().optional().nullable(),
    });

    const data = patchSchema.parse(body);

    const todo = await prisma.todoItem.update({
      where: { id },
      data: {
        ...(data.completed !== undefined && { completed: data.completed }),
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.priority !== undefined && { priority: data.priority }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.dueDate !== undefined && { 
          dueDate: data.dueDate ? new Date(data.dueDate) : null 
        }),
        ...(data.subjectId !== undefined && { subjectId: data.subjectId }),
      },
      include: {
        subject: true,
      },
    });

    return NextResponse.json(todo);
  } catch (error) {
    console.error("[TODO_PATCH]", error);
    if (error instanceof z.ZodError) {
      return new NextResponse(error.errors[0]?.message || "Invalid input", { status: 400 });
    }
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// PUT update todo (full update)
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    // Verify the todo belongs to the user
    const existingTodo = await prisma.todoItem.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingTodo) {
      return new NextResponse("Todo not found", { status: 404 });
    }

    const putSchema = z.object({
      title: z.string().min(1).max(200),
      description: z.string().max(500).optional().nullable(),
    });

    const data = putSchema.parse(body);

    const todo = await prisma.todoItem.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
      },
      include: {
        subject: true,
      },
    });

    return NextResponse.json(todo);
  } catch (error) {
    console.error("[TODO_PUT]", error);
    if (error instanceof z.ZodError) {
      return new NextResponse(error.errors[0]?.message || "Invalid input", { status: 400 });
    }
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE todo
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    // Verify the todo belongs to the user
    const existingTodo = await prisma.todoItem.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingTodo) {
      return new NextResponse("Todo not found", { status: 404 });
    }

    await prisma.todoItem.delete({
      where: { id },
    });

    return new NextResponse("Deleted", { status: 204 });
  } catch (error) {
    console.error("[TODO_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
