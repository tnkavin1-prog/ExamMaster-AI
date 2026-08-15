'use client';

import { useMemo, useState } from 'react';

export interface ReviewItem {
  id: string;
  number: number;
  questionId: string;
  result: 'correct' | 'wrong' | 'skipped';
  selectedIndex: number | null;
  marksAwarded: number | null;
  timeSpentSeconds: number;
  question: {
    subject: string;
    topic: string;
    difficulty: 'EASY' | 'MEDIUM' | 'HARD';
    text: string;
    correctOptionIndex: number;
    explanation: string | null;
    options: string[];
  };
}

type Filter = 'ALL' | 'correct' | 'wrong' | 'skipped';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const FILTER_LABELS: Record<Filter, string> = {
  ALL: 'All',
  correct: 'Correct',
  wrong: 'Incorrect',
  skipped: 'Skipped',
};

const RESULT_BADGE: Record<ReviewItem['result'], { label: string; cls: string }> = {
  correct: { label: 'Correct', cls: 'bg-green-100 text-green-700' },
  wrong: { label: 'Incorrect', cls: 'bg-red-100 text-red-700' },
  skipped: { label: 'Skipped', cls: 'bg-slate-100 text-slate-500' },
};

const DIFF_CLASS: Record<string, string> = {
  EASY: 'bg-green-50 text-green-700',
  MEDIUM: 'bg-amber-50 text-amber-700',
  HARD: 'bg-red-50 text-red-700',
};

interface Props {
  items: ReviewItem[];
  canBookmark: boolean;
  initialBookmarked: string[]; // questionIds
}

export default function SolutionReview({ items, canBookmark, initialBookmarked }: Props) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const [bookmarked, setBookmarked] = useState<Set<string>>(new Set(initialBookmarked));
  const [toggling, setToggling] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      ALL: items.length,
      correct: items.filter((i) => i.result === 'correct').length,
      wrong: items.filter((i) => i.result === 'wrong').length,
      skipped: items.filter((i) => i.result === 'skipped').length,
    }),
    [items],
  );

  const visible = filter === 'ALL' ? items : items.filter((i) => i.result === filter);

  async function toggleBookmark(questionId: string) {
    if (!canBookmark || toggling) return;
    setToggling(questionId);
    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId }),
    });
    if (res.ok) {
      const data = await res.json();
      setBookmarked((prev) => {
        const next = new Set(prev);
        if (data.bookmarked) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
    }
    setToggling(null);
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-bold">Solutions & Review</h2>

      <div className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(FILTER_LABELS) as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              filter === f
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {FILTER_LABELS[f]} ({counts[f]})
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {visible.length === 0 && (
          <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500">
            No questions in this category.
          </p>
        )}

        {visible.map((item) => {
          const badge = RESULT_BADGE[item.result];
          const isBookmarked = bookmarked.has(item.questionId);
          return (
            <article key={item.id} className="rounded-xl border border-slate-200 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-400">Q{item.number}</span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {item.question.subject}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">
                  {item.question.topic}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${DIFF_CLASS[item.question.difficulty]}`}
                >
                  {item.question.difficulty}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}>
                  {badge.label}
                  {item.marksAwarded !== null && item.marksAwarded !== 0
                    ? ` (${item.marksAwarded > 0 ? '+' : ''}${item.marksAwarded})`
                    : ''}
                </span>
                {canBookmark && (
                  <button
                    onClick={() => toggleBookmark(item.questionId)}
                    disabled={toggling === item.questionId}
                    className={`ml-auto rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      isBookmarked
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : 'border-slate-300 bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {isBookmarked ? '★ Bookmarked' : '☆ Bookmark'}
                  </button>
                )}
              </div>

              <p className="mt-3 font-medium leading-relaxed">{item.question.text}</p>

              <div className="mt-3 space-y-1.5">
                {item.question.options.map((opt, i) => {
                  const isCorrect = i === item.question.correctOptionIndex;
                  const isWrongPick = i === item.selectedIndex && item.result === 'wrong';
                  return (
                    <div
                      key={i}
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm ${
                        isCorrect
                          ? 'border-green-300 bg-green-50'
                          : isWrongPick
                            ? 'border-red-300 bg-red-50'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <span className="font-bold text-slate-400">{LETTERS[i]}.</span>
                      <span className="flex-1">{opt}</span>
                      {isCorrect && (
                        <span className="text-xs font-bold text-green-600">✓ Correct</span>
                      )}
                      {isWrongPick && (
                        <span className="text-xs font-bold text-red-600">Your answer</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {item.question.explanation && (
                <div className="mt-3 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span className="font-semibold text-slate-700">Explanation: </span>
                  {item.question.explanation}
                </div>
              )}

              <p className="mt-2 text-xs text-slate-400">
                Time spent: {item.timeSpentSeconds}s
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}