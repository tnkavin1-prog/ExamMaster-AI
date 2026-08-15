import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const exams = await prisma.exam.findMany({
    where: { published: true, generated: false },
    select: { id: true, title: true },
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json({ exams });
}