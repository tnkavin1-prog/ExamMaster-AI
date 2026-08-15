import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

const PAGE_SIZE = 10;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const subject = searchParams.get('subject') ?? '';
  const difficulty = searchParams.get('difficulty') ?? '';
  const search = searchParams.get('search') ?? '';
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);

  const where: Prisma.ExamQuestionWhereInput = {
    exam: { generated: false },
    ...(subject ? { subject } : {}),
    ...(difficulty ? { difficulty: difficulty as Prisma.ExamQuestionWhereInput['difficulty'] } : {}),
    ...(search ? { text: { contains: search } } : {}),
  };

  const [total, items] = await prisma.$transaction([
    prisma.examQuestion.count({ where }),
    prisma.examQuestion.findMany({
      where,
      orderBy: [{ subject: 'asc' }, { order: 'asc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { options: { orderBy: { order: 'asc' } }, exam: { select: { title: true } } },
    }),
  ]);

  return NextResponse.json({ items, total, page, pageSize: PAGE_SIZE });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Admins only.' }, { status: 403 });

  let body: {
    examId?: string;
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

  const options = (body.options ?? []).map((o) => o?.trim()).filter(Boolean);
  if (!body.examId || !body.subject?.trim() || !body.text?.trim()) {
    return NextResponse.json({ error: 'Exam, subject and question text are required.' }, { status: 400 });
  }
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

  const exam = await prisma.exam.findUnique({ where: { id: body.examId } });
  if (!exam) return NextResponse.json({ error: 'Exam not found.' }, { status: 404 });

  const maxOrder = await prisma.examQuestion.aggregate({
    where: { examId: exam.id },
    _max: { order: true },
  });

  const question = await prisma.examQuestion.create({
    data: {
      examId: exam.id,
      subject: body.subject.trim(),
      topic: body.topic?.trim() || 'General',
      difficulty: (['EASY', 'MEDIUM', 'HARD'].includes(body.difficulty ?? '')
        ? body.difficulty
        : 'MEDIUM') as 'EASY' | 'MEDIUM' | 'HARD',
      text: body.text.trim(),
      correctOptionIndex: body.correctOptionIndex!,
      explanation: body.explanation?.trim() || null,
      order: (maxOrder._max.order ?? 0) + 1,
      options: { create: options.map((text, idx) => ({ text, order: idx })) },
    },
  });

  return NextResponse.json({ id: question.id });
}