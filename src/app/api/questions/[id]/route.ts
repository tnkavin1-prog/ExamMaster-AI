import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

async function requireAdmin() {
  const session = await getSessionUser();
  if (!session) return { error: NextResponse.json({ error: 'Unauthorized.' }, { status: 401 }) };
  if (session.role !== 'ADMIN')
    return { error: NextResponse.json({ error: 'Admins only.' }, { status: 403 }) };
  return { error: null };
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;

  let body: {
    subject?: string;
    topic?: string;
    difficulty?: string;
    text?: string;
    correctOptionIndex?: number;
    explanation?: string;
    options?: string[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const existing = await prisma.examQuestion.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Question not found.' }, { status: 404 });

  const options = (body.options ?? []).map((o) => o?.trim()).filter(Boolean);
  if (options.length < 2) {
    return NextResponse.json({ error: 'At least 2 options are required.' }, { status: 400 });
  }
  if (
    !Number.isInteger(body.correctOptionIndex) ||
    body.correctOptionIndex! < 0 ||
    body.correctOptionIndex! >= options.length
  ) {
    return NextResponse.json({ error: 'Correct option index is out of range.' }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.examOption.deleteMany({ where: { questionId: existing.id } }),
    prisma.examQuestion.update({
      where: { id: existing.id },
      data: {
        subject: body.subject?.trim() || existing.subject,
        topic: body.topic?.trim() || existing.topic,
        difficulty: (['EASY', 'MEDIUM', 'HARD'].includes(body.difficulty ?? '')
          ? body.difficulty
          : existing.difficulty) as 'EASY' | 'MEDIUM' | 'HARD',
        text: body.text?.trim() || existing.text,
        correctOptionIndex: body.correctOptionIndex!,
        explanation: body.explanation?.trim() ?? existing.explanation,
        options: { create: options.map((text, idx) => ({ text, order: idx })) },
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;
  try {
    await prisma.examQuestion.delete({ where: { id } });
  } catch {
    return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}