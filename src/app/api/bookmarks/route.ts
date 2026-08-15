import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'Sign in to bookmark questions.' }, { status: 401 });
  }

  let body: { questionId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const questionId = body.questionId;
  if (!questionId) {
    return NextResponse.json({ error: 'questionId is required.' }, { status: 400 });
  }

  const question = await prisma.examQuestion.findUnique({ where: { id: questionId } });
  if (!question) {
    return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
  }

  const existing = await prisma.bookmark.findFirst({
    where: { userId: session.id, examQuestionId: questionId },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { id: existing.id } });
    return NextResponse.json({ bookmarked: false });
  }

  await prisma.bookmark.create({ data: { userId: session.id, examQuestionId: questionId, type: 'QUESTION' } });
  return NextResponse.json({ bookmarked: true });
}