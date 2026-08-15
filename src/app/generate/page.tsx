import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import BlueprintForm from './BlueprintForm';

export const dynamic = 'force-dynamic';

export default async function GeneratePage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/generate');

  const subjects = await prisma.examQuestion.groupBy({
    by: ['subject'],
    where: { exam: { generated: false, published: true } },
    _count: true,
    orderBy: { subject: 'asc' },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Adaptive Mock Generator 🎯</h1>
        <p className="mt-1 text-sm text-slate-500">
          Build a custom mock from the question bank. Choose how many questions you want from
          each subject and the difficulty mix — Examverse assembles the paper instantly.
        </p>
      </div>
      <BlueprintForm
        subjects={subjects.map((s) => ({ subject: s.subject, available: s._count }))}
      />
    </div>
  );
}