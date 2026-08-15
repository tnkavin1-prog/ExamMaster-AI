import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import ExamRunner from '@/components/ExamRunner';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ examId: string }>;
  searchParams: Promise<{ mode?: string }>;
}

export default async function TakeExamPage({ params, searchParams }: Props) {
  const { examId } = await params;
  const { mode } = await searchParams;
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    select: {
      id: true,
      title: true,
      published: true,
      durationMinutes: true,
      marksPerCorrect: true,
      negativePerWrong: true,
    },
  });

  if (!exam || !exam.published) notFound();

  const examMode = mode === 'practice' ? 'PRACTICE' : 'MOCK';

  return <ExamRunner exam={exam} mode={examMode} />;
}