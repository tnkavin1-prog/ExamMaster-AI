import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { formatTimeTaken } from '@/lib/time';
import SolutionReview, { type ReviewItem } from '@/components/SolutionReview';
import RetryWrongButton from '@/components/RetryWrongButton';
import type { Difficulty } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ attemptId: string }>;
}

export default async function ResultPage({ params }: Props) {
  const { attemptId } = await params;
  const [attempt, user] = await Promise.all([
    prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: true,
        answers: {
          include: { question: { include: { options: { orderBy: { order: 'asc' } } } } },
        },
      },
    }),
    getSessionUser(),
  ]);

  if (!attempt) notFound();

  if (attempt.status === 'IN_PROGRESS') {
    return (
      <div className="mx-auto max-w-xl rounded-xl bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold">Test still in progress</h1>
        <p className="mt-2 text-sm text-slate-500">This attempt has not been submitted yet.</p>
        <Link
          href={`/exam/${attempt.examId}/take`}
          className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Resume Test
        </Link>
      </div>
    );
  }

  const isPractice = attempt.mode === 'PRACTICE';
  const answers = [...attempt.answers].sort((a, b) => a.question.order - b.question.order);

  const correct = attempt.correctCount ?? 0;
  const wrong = attempt.wrongCount ?? 0;
  const skipped = attempt.skippedCount ?? 0;
  const attempted = correct + wrong;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const score = attempt.score ?? 0;

  interface Agg {
    total: number;
    correct: number;
    wrong: number;
    skipped: number;
    marks: number;
  }
  const newAgg = (): Agg => ({ total: 0, correct: 0, wrong: 0, skipped: 0, marks: 0 });
  const bump = (row: Agg, a: (typeof answers)[number]) => {
    row.total += 1;
    row.marks += a.marksAwarded ?? 0;
    if (a.markedCorrect === true) row.correct += 1;
    else if (a.markedCorrect === false) row.wrong += 1;
    else row.skipped += 1;
  };

  const subjectStats = new Map<string, Agg>();
  const difficultyStats = new Map<Difficulty, Agg>();
  for (const a of answers) {
    const s = subjectStats.get(a.question.subject) ?? newAgg();
    bump(s, a);
    subjectStats.set(a.question.subject, s);

    const d = difficultyStats.get(a.question.difficulty as Difficulty) ?? newAgg();
    bump(d, a);
    difficultyStats.set(a.question.difficulty as Difficulty, d);
  }

  const slowest = [...answers].sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds).slice(0, 5);

  const questionIds = answers.map((a) => a.questionId);
  const bookmarked = user
    ? (
        await prisma.bookmark.findMany({
          where: { userId: user.id, examQuestionId: { in: questionIds } },
          select: { examQuestionId: true },
        })
      )
        .map((b) => b.examQuestionId)
        .filter((id): id is string => id !== null)
    : [];

  const reviewItems: ReviewItem[] = answers.map((a, idx) => ({
    id: a.id,
    number: idx + 1,
    questionId: a.questionId,
    result:
      a.markedCorrect === true ? 'correct' : a.markedCorrect === false ? 'wrong' : 'skipped',
    selectedIndex: a.selectedIndex,
    marksAwarded: a.marksAwarded,
    timeSpentSeconds: a.timeSpentSeconds,
    question: {
      subject: a.question.subject,
      topic: a.question.topic,
      difficulty: a.question.difficulty as Difficulty,
      text: a.question.text,
      correctOptionIndex: a.question.correctOptionIndex,
      explanation: a.question.explanation,
      options: a.question.options.map((o) => o.text),
    },
  }));

  const stats = [
    { label: 'Correct', value: String(correct), cls: 'text-green-600' },
    { label: 'Incorrect', value: String(wrong), cls: 'text-red-600' },
    { label: 'Skipped', value: String(skipped), cls: 'text-slate-500' },
    { label: 'Accuracy', value: `${accuracy}%`, cls: 'text-indigo-600' },
    { label: 'Time Taken', value: formatTimeTaken(attempt.timeTakenSeconds ?? 0), cls: '' },
    {
      label: 'Percentile',
      value: attempt.percentile !== null ? String(attempt.percentile) : '—',
      cls: 'text-purple-600',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                isPractice
                  ? 'bg-emerald-100 text-emerald-700'
                  : attempt.status === 'AUTO_SUBMITTED'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-green-100 text-green-700'
              }`}
            >
              {isPractice
                ? 'Practice session'
                : attempt.status === 'AUTO_SUBMITTED'
                  ? 'Auto-submitted (time over)'
                  : 'Submitted'}
            </span>
            <h1 className="mt-2 text-xl font-bold sm:text-2xl">{attempt.exam.title}</h1>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium uppercase text-slate-400">Score</p>
            <p className="text-3xl font-extrabold text-indigo-600">
              {score}
              <span className="text-lg font-semibold text-slate-400">
                {' '}
                / {attempt.exam.totalMarks}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl bg-slate-50 p-4 text-center">
              <p className="text-xs font-medium uppercase text-slate-400">{s.label}</p>
              <p className={`mt-1 text-xl font-bold ${s.cls}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {!isPractice && wrong > 0 && (
          <div className="mt-6">
            <RetryWrongButton attemptId={attempt.id} />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-lg font-bold">Subject-wise Analysis</h2>
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="py-2 pr-2">Subject</th>
                <th className="py-2 text-center">✓</th>
                <th className="py-2 text-center">✗</th>
                <th className="py-2 text-center">—</th>
                <th className="py-2 text-center">Marks</th>
              </tr>
            </thead>
            <tbody>
              {Array.from(subjectStats.entries()).map(([subject, s]) => (
                <tr key={subject} className="border-b border-slate-100 last:border-0">
                  <td className="py-2.5 pr-2 font-medium">{subject}</td>
                  <td className="py-2.5 text-center font-semibold text-green-600">{s.correct}</td>
                  <td className="py-2.5 text-center font-semibold text-red-600">{s.wrong}</td>
                  <td className="py-2.5 text-center text-slate-500">{s.skipped}</td>
                  <td className="py-2.5 text-center font-bold">
                    {Math.round(s.marks * 100) / 100}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-lg font-bold">Difficulty-wise Performance</h2>
            <div className="mt-4 space-y-3">
              {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((diff) => {
                const s = difficultyStats.get(diff);
                if (!s) return null;
                const acc = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
                return (
                  <div key={diff}>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{diff}</span>
                      <span className="text-slate-500">
                        {s.correct}/{s.total} · {acc}%
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          diff === 'EASY'
                            ? 'bg-green-500'
                            : diff === 'MEDIUM'
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${acc}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-lg font-bold">Time Analysis — slowest questions</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {slowest.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3">
                  <span className="truncate text-slate-600">
                    Q{answers.indexOf(a) + 1} · {a.question.subject}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        a.markedCorrect === true
                          ? 'bg-green-500'
                          : a.markedCorrect === false
                            ? 'bg-red-500'
                            : 'bg-slate-300'
                      }`}
                    />
                    <span className="font-mono font-semibold">{a.timeSpentSeconds}s</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <SolutionReview
        items={reviewItems}
        canBookmark={!!user}
        initialBookmarked={bookmarked}
      />

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/exam/${attempt.examId}`}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Take Another Mock
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Home
        </Link>
        {user && (
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            My Dashboard
          </Link>
        )}
      </div>
    </div>
  );
}