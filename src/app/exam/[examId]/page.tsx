import { prisma } from '@/lib/prisma';
import Link from 'next/link';

interface Props {
  params: Promise<{ examId: string }>;
}

export default async function ExamPage({ params }: Props) {
  const { examId } = await params;
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { questions: true },
  });

  if (!exam) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Exam not found</h1>
        <Link href="/" className="mt-4 inline-block text-indigo-600 hover:underline">
          ← Back to home
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/" className="text-sm text-slate-400 hover:text-slate-200">
        ← All exams
      </Link>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{exam.title}</h1>

      {exam.description && (
        <p className="mt-3 text-slate-300 leading-relaxed">{exam.description}</p>
      )}

      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-indigo-900/40 px-3 py-1 text-indigo-300">
          {exam.questions.length} questions
        </span>
        <span className="rounded-full bg-amber-900/40 px-3 py-1 text-amber-300">
          {exam.durationMinutes} min
        </span>
        <span className="rounded-full bg-emerald-900/40 px-3 py-1 text-emerald-300">
          +{exam.marksPerCorrect} / −{exam.negativePerWrong}
        </span>
        {exam.shuffleQuestions && (
          <span className="rounded-full bg-purple-900/40 px-3 py-1 text-purple-300">
            Shuffled
          </span>
        )}
      </div>

      {exam.instructions && (
        <div className="mt-8 rounded-xl border border-slate-700 bg-slate-800/50 p-6">
          <h2 className="text-lg font-bold text-slate-100">Instructions</h2>
          <ol className="mt-3 list-decimal list-inside space-y-1 text-sm text-slate-300">
            {exam.instructions.split('\n').map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/exam/${exam.id}/take`}
            className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white transition hover:bg-indigo-700 sm:w-auto"
          >
            Start Mock Test
          </Link>
          <Link
            href={`/exam/${exam.id}/take?mode=practice`}
            className="inline-flex w-full items-center justify-center rounded-xl border-2 border-emerald-500 bg-emerald-50 px-6 py-3.5 text-base font-bold text-emerald-700 transition hover:bg-emerald-100 sm:w-auto"
          >
            Practice Mode — untimed, instant solutions
          </Link>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          The mock timer starts immediately and the attempt is refresh-safe. Questions and
          options are shuffled per attempt.
        </p>
    </main>
  );
}
