'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import QuestionCard from './QuestionCard';
import QuestionPalette, { type PaletteItem } from './QuestionPalette';
import Timer from './Timer';
import { formatClock } from '@/lib/time';
import { STATUS_LABELS, STATUS_ORDER } from '@/lib/status';
import type {
  AttemptMode,
  ClientQuestion,
  ExamMeta,
  QuestionStatus,
  ResumeAnswer,
  RunnerMode,
  StartResponse,
} from '@/lib/types';

interface AnswerState {
  selectedIndex: number | null;
  status: QuestionStatus;
  timeSpentSeconds: number;
}

interface ExamRunnerProps {
  exam: ExamMeta;
  mode: RunnerMode;
}

const STORAGE_KEY_PREFIX = 'examverse:attempt:';

function blankAnswers(
  questions: ClientQuestion[],
  resume: ResumeAnswer[] | null,
): Record<string, AnswerState> {
  const map: Record<string, AnswerState> = {};
  const resumeByQ = new Map((resume ?? []).map((r) => [r.questionId, r]));

  questions.forEach((q, i) => {
    const r = resumeByQ.get(q.id);
    map[q.id] = {
      selectedIndex: r?.selectedIndex ?? null,
      status: r?.status ?? (i === 0 ? 'NOT_ANSWERED' : 'NOT_VISITED'),
      timeSpentSeconds: r?.timeSpentSeconds ?? 0,
    };
  });
  return map;
}

export default function ExamRunner({ exam, mode }: ExamRunnerProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<'loading' | 'running' | 'submitting' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [activeMode, setActiveMode] = useState<AttemptMode>(mode);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMinutes * 60);
  const [elapsed, setElapsed] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const currentIndexRef = useRef(0);
  const secondsLeftRef = useRef(exam.durationMinutes * 60);
  const elapsedRef = useRef(0);
  const submittingRef = useRef(false);

  const isPractice = activeMode === 'PRACTICE';

  /* ---------------- submit ---------------- */

  async function performSubmit(
    id: string,
    auto: boolean,
    finalAnswers: Record<string, AnswerState>,
  ) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPhase('submitting');

    try {
      const isPracticeNow = activeMode === 'PRACTICE';
      const timeTaken = isPracticeNow
        ? elapsedRef.current
        : exam.durationMinutes * 60 - Math.max(0, secondsLeftRef.current);

      const payload = {
        autoSubmitted: auto,
        timeTakenSeconds: timeTaken,
        answers: questions.map((q) => {
          const a = finalAnswers[q.id];
          return {
            questionId: q.id,
            selectedIndex: a?.selectedIndex ?? null,
            status: a?.status ?? ('NOT_VISITED' satisfies QuestionStatus),
            timeSpentSeconds: a?.timeSpentSeconds ?? 0,
          };
        }),
      };

      const res = await fetch(`/api/attempts/${id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Unable to submit the test.');

      window.localStorage.removeItem(STORAGE_KEY_PREFIX + exam.id);
      router.replace(`/result/${id}`);
    } catch (err) {
      submittingRef.current = false;
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit the test.');
      setPhase('error');
    }
  }

  /* ---------------- init: create / resume attempt ---------------- */

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const storageKey = STORAGE_KEY_PREFIX + exam.id;
        const stored = window.localStorage.getItem(storageKey);

        const res = await fetch(`/api/exams/${exam.id}/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ attemptId: stored, mode }),
        });
        if (!res.ok) throw new Error('Unable to start the exam.');

        const data: StartResponse = await res.json();

        if (data.status !== 'IN_PROGRESS') {
          router.replace(`/result/${data.attemptId}`);
          return;
        }

        window.localStorage.setItem(storageKey, data.attemptId);
        if (cancelled) return;

        const fresh = blankAnswers(data.questions, data.resumeAnswers);
        setAttemptId(data.attemptId);
        setQuestions(data.questions);
        setActiveMode(data.mode);
        setAnswers(fresh);

        if (data.mode !== 'PRACTICE') {
          const elapsedServer = Math.floor(
            (Date.now() - new Date(data.startedAt).getTime()) / 1000,
          );
          const remaining = Math.max(0, exam.durationMinutes * 60 - elapsedServer);
          setSecondsLeft(remaining);
          secondsLeftRef.current = remaining;

          if (remaining === 0) {
            void performSubmit(data.attemptId, true, fresh);
            return;
          }
        }
        setPhase('running');
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
          setPhase('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam.id, exam.durationMinutes, mode, router]);

  /* ---------------- timer ---------------- */

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = setInterval(() => {
      const q = questions[currentIndexRef.current];
      if (q) {
        setAnswers((prev) => {
          const cur = prev[q.id];
          if (!cur) return prev;
          return { ...prev, [q.id]: { ...cur, timeSpentSeconds: cur.timeSpentSeconds + 1 } };
        });
      }
      if (isPractice) {
        setElapsed((e) => e + 1);
      } else {
        setSecondsLeft((s) => Math.max(0, s - 1));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, questions, isPractice]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  useEffect(() => {
    if (phase === 'running' && !isPractice && secondsLeft <= 0 && attemptId) {
      void performSubmit(attemptId, true, answers);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, phase, isPractice]);

  /* ---------------- refresh guard ---------------- */

  useEffect(() => {
    if (phase !== 'running') return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [phase]);

  /* ---------------- navigation & actions ---------------- */

  const goTo = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(index, questions.length - 1));
      setCurrentIndex(next);
      currentIndexRef.current = next;
      setAnswers((prev) => {
        const q = questions[next];
        const a = prev[q.id];
        if (a && a.status === 'NOT_VISITED') {
          return { ...prev, [q.id]: { ...a, status: 'NOT_ANSWERED' } };
        }
        return prev;
      });
      setPaletteOpen(false);
    },
    [questions],
  );

  const currentQuestion = questions[currentIndex];

  const selectOption = (displayIndex: number) => {
    if (!currentQuestion) return;
    const originalIndex = currentQuestion.options[displayIndex]?.order;
    if (originalIndex === undefined) return;
    setAnswers((prev) => {
      const a = prev[currentQuestion.id];
      if (!a) return prev;
      const marked = a.status === 'MARKED_FOR_REVIEW' || a.status === 'ANSWERED_AND_MARKED';
      const status: QuestionStatus = marked ? 'ANSWERED_AND_MARKED' : 'ANSWERED';
      return { ...prev, [currentQuestion.id]: { ...a, selectedIndex: originalIndex, status } };
    });
  };

  const clearResponse = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const a = prev[currentQuestion.id];
      if (!a) return prev;
      const status: QuestionStatus =
        a.status === 'ANSWERED_AND_MARKED'
          ? 'MARKED_FOR_REVIEW'
          : a.status === 'ANSWERED'
            ? 'NOT_ANSWERED'
            : a.status;
      return { ...prev, [currentQuestion.id]: { ...a, selectedIndex: null, status } };
    });
  };

  const markForReviewAndNext = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const a = prev[currentQuestion.id];
      if (!a) return prev;
      const status: QuestionStatus =
        a.selectedIndex !== null ? 'ANSWERED_AND_MARKED' : 'MARKED_FOR_REVIEW';
      return { ...prev, [currentQuestion.id]: { ...a, status } };
    });
    if (currentIndex < questions.length - 1) goTo(currentIndex + 1);
  };

  const checkAnswer = () => {
    if (!currentQuestion || !isPractice) return;
    if ((answers[currentQuestion.id]?.selectedIndex ?? null) === null) return;
    setRevealed((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const saveAndNext = () => {
    if (isPractice && currentQuestion) {
      setRevealed((prev) => ({ ...prev, [currentQuestion.id]: true }));
    }
    if (currentIndex < questions.length - 1) goTo(currentIndex + 1);
  };

  /* ---------------- derived state ---------------- */

  const summary = useMemo(() => {
    const s: Record<QuestionStatus, number> = {
      ANSWERED: 0,
      NOT_ANSWERED: 0,
      NOT_VISITED: 0,
      MARKED_FOR_REVIEW: 0,
      ANSWERED_AND_MARKED: 0,
    };
    questions.forEach((q) => {
      s[answers[q.id]?.status ?? ('NOT_VISITED' as QuestionStatus)] += 1;
    });
    return s;
  }, [answers, questions]);

  const paletteItems: PaletteItem[] = useMemo(
    () =>
      questions.map((q, index) => ({
        index,
        status: answers[q.id]?.status ?? ('NOT_VISITED' as QuestionStatus),
      })),
    [answers, questions],
  );

  const isLast = currentIndex === questions.length - 1;

  /* ---------------- render ---------------- */

  if (phase === 'loading') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-500">Preparing your test…</p>
        </div>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="mx-auto max-w-md rounded-xl bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-red-600">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-500">{errorMsg}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Retry
          </button>
          <a
            href="/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Home
          </a>
        </div>
      </div>
    );
  }

  if (phase === 'submitting') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-500">Submitting your answers…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      {/* ------- main column ------- */}
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold sm:text-base">{exam.title}</h1>
            <p className="text-xs text-slate-500">
              Question {currentIndex + 1} of {questions.length}
              {isPractice && (
                <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                  Practice
                </span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              onClick={() => setPaletteOpen((o) => !o)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 lg:hidden"
            >
              Palette
            </button>
            {isPractice ? (
              <div className="rounded-lg bg-slate-900 px-3 py-1.5 font-mono text-lg font-bold tabular-nums text-white">
                {formatClock(elapsed)}
              </div>
            ) : (
              <Timer secondsLeft={secondsLeft} />
            )}
            <button
              onClick={() => setShowConfirm(true)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Submit
            </button>
          </div>
        </div>

        {currentQuestion && (
          <QuestionCard
            question={currentQuestion}
            questionNumber={currentIndex + 1}
            selectedIndex={answers[currentQuestion.id]?.selectedIndex ?? null}
            onSelect={selectOption}
            marksPerCorrect={exam.marksPerCorrect}
            negativePerWrong={exam.negativePerWrong}
            revealed={isPractice && !!revealed[currentQuestion.id]}
          />
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            onClick={() => goTo(currentIndex - 1)}
            disabled={currentIndex === 0}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Previous
          </button>
          <button
            onClick={clearResponse}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Clear Response
          </button>
          {isPractice && (
            <button
              onClick={checkAnswer}
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              Check Answer
            </button>
          )}
          <button
            onClick={markForReviewAndNext}
            className="rounded-lg border border-purple-300 bg-purple-50 px-4 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-100"
          >
            {isLast ? 'Mark for Review' : 'Mark for Review & Next'}
          </button>
          <button
            onClick={saveAndNext}
            disabled={isLast}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save & Next →
          </button>
        </div>
      </div>

      {/* ------- palette ------- */}
      <aside className={`${paletteOpen ? 'block' : 'hidden'} shrink-0 lg:block lg:w-80`}>
        <QuestionPalette
          items={paletteItems}
          currentIndex={currentIndex}
          onSelect={goTo}
          summary={summary}
        />
      </aside>

      {/* ------- confirm modal ------- */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">
              {isPractice ? 'Finish practice session?' : 'Submit test?'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isPractice
                ? 'You can review your session summary below.'
                : `Time remaining: ${formatClock(secondsLeft)}. You cannot change answers after submitting.`}
            </p>

            <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
              {STATUS_ORDER.map((status) => (
                <div key={status} className="flex justify-between">
                  <span className="text-slate-600">{STATUS_LABELS[status]}</span>
                  <span className="font-bold">{summary[status]}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {isPractice ? 'Keep Practicing' : 'Keep Solving'}
              </button>
              <button
                onClick={() => attemptId && void performSubmit(attemptId, false, answers)}
                disabled={!attemptId}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                {isPractice ? 'Finish' : 'Final Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}