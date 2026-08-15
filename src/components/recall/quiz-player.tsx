"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  SkipForward,
  Flag,
  Brain,
  Trophy,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { looksMultiQuestion } from "@/lib/reasoning-recall/segmentation";
import { submitRecallAnswer, skipRecallQuestion, completeRecallSession } from "@/server/actions/reasoning-recall";

export interface PlayerQuestion {
  id: string;
  text: string;
  options: string[];
  difficulty: string;
  topic: string | null;
  explanation: string | null;
  answerStatus: string;
  provenance?: string; // "Day N · Subject · filename"
}

export interface PlayerAnswer {
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean | null;
  skipped: boolean;
  answered: boolean;
}

interface QuizPlayerProps {
  sessionId: string;
  mode: string;
  initialQuestions: PlayerQuestion[];
  initialAnswers?: PlayerAnswer[];
  initialCompleted?: { correctCount: number; incorrectCount: number; skippedCount: number; quizSize: number };
}

type QuestionState = PlayerAnswer & {
  correctIndex?: number | null;
};

export function QuizPlayer({
  sessionId,
  mode,
  initialQuestions,
  initialAnswers,
  initialCompleted,
}: QuizPlayerProps) {
  const router = useRouter();
  const [questions, setQuestions] = useState<PlayerQuestion[]>(initialQuestions);
  const [progress, setProgress] = useState<Record<string, QuestionState>>(() => {
    const map: Record<string, QuestionState> = {};
    for (const a of initialAnswers ?? []) map[a.questionId] = a;
    return map;
  });
  const [index, setIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [summary, setSummary] = useState(initialCompleted ?? null);
  const answerStartRef = useRef(Date.now());

  useEffect(() => {
    answerStartRef.current = Date.now();
  }, [index]);

  const q = questions[index];
  const answered = useMemo(() => {
    if (!q) return false;
    const st = progress[q.id];
    return !!st && (st.answered || st.skipped);
  }, [q, progress]);

  const answeredCount = Object.values(progress).filter((s) => s.answered || s.skipped).length;

  const markAnswered = useCallback((state: QuestionState) => {
    setProgress((prev) => ({ ...prev, [state.questionId]: state }));
  }, []);

  const onSelect = async (optionIndex: number) => {
    if (!q || answered || submitting) return;
    setSubmitting(true);
    const responseTimeMs = Date.now() - answerStartRef.current;
    try {
      const res = await submitRecallAnswer({
        sessionId,
        questionId: q.id,
        selectedIndex: optionIndex,
        responseTimeMs,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      markAnswered({
        questionId: q.id,
        selectedIndex: optionIndex,
        isCorrect: res.data!.isCorrect,
        skipped: false,
        answered: true,
        correctIndex: res.data!.correctIndex,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onSkip = async () => {
    if (!q || answered || submitting) return;
    setSubmitting(true);
    try {
      const res = await skipRecallQuestion({ sessionId, questionId: q.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      markAnswered({ questionId: q.id, selectedIndex: null, isCorrect: null, skipped: true, answered: true });
    } finally {
      setSubmitting(false);
    }
  };

  const finish = async () => {
    const res = await completeRecallSession(sessionId);
    if (!res.ok) toast.error(res.error);
    const correctCount = Object.values(progress).filter((s) => s.isCorrect === true).length;
    const incorrectCount = Object.values(progress).filter((s) => s.isCorrect === false).length;
    const skippedCount = Object.values(progress).filter((s) => s.skipped).length;
    setSummary({ correctCount, incorrectCount, skippedCount, quizSize: questions.length });
    setFinished(true);
  };

  if (finished || (summary && questions.length === 0)) {
    const total = summary?.quizSize ?? 0;
    const correct = summary?.correctCount ?? 0;
    const wrong = summary?.incorrectCount ?? 0;
    const skipped = summary?.skippedCount ?? 0;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-violet-500 text-white shadow-glow">
              <Trophy className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold">Session complete</h1>
            <p className="text-muted-foreground">
              {mode.replaceAll("_", " ").toLowerCase()} · {total} questions
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black tracking-tight">{pct}%</span>
              <span className="text-muted-foreground">
                {correct} correct · {wrong} wrong · {skipped} skipped
              </span>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => router.push("/recall")}>
                <BarChart3 className="h-4 w-4" /> Dashboard
              </Button>
              <Button variant="outline" onClick={() => router.push("/recall/review")}>
                Review mistakes <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!q) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <Brain className="h-10 w-10 text-primary" />
            <p className="text-muted-foreground">No questions in this session.</p>
            <Button asChild variant="outline">
              <Link href="/recall/learn">Pick a mode</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const st = progress[q.id];

  // Atomic-render guard: a concatenated block must never be quizzed.
  const blocked = looksMultiQuestion(q.text);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" /> Prev
        </button>
        <div className="flex-1">
          <Progress value={(answeredCount / Math.max(1, questions.length)) * 100} className="h-2" />
          <p className="mt-1 text-center text-xs text-muted-foreground">
            {index + 1} / {questions.length} · {answeredCount} answered
          </p>
        </div>
        <button
          onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
          disabled={index === questions.length - 1}
          className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        >
          Next <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{q.difficulty}</Badge>
            {q.topic && <Badge variant="outline">{q.topic}</Badge>}
            {q.answerStatus === "UNKNOWN" && (
              <Badge className="bg-amber-500/15 text-amber-400 ring-amber-400/30">No official answer</Badge>
            )}
            {q.provenance && (
              <Badge variant="outline" className="text-muted-foreground" title="Question source">
                {q.provenance}
              </Badge>
            )}
          </div>
          <h2 className="text-lg font-semibold leading-relaxed">{q.text}</h2>

          {blocked ? (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-4 text-sm text-amber-300">
              This entry still looks like a concatenated question block and cannot be quizzed.
              Split it into atomic questions from the Review page.
            </div>
          ) : (
            <>
              <div className="space-y-2 pt-2">
                {q.options.map((opt, i) => {
                  const revealed = st?.answered || st?.skipped;
                  const picked = st?.selectedIndex === i;
                  const correct = st?.correctIndex === i;
                  return (
                    <button
                      key={i}
                      disabled={revealed || submitting}
                      onClick={() => onSelect(i)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all",
                        !revealed &&
                          "border-border/60 bg-white/5 hover:border-primary/40 hover:bg-primary/5",
                        revealed && picked && (st?.isCorrect ? "border-emerald-400/50 bg-emerald-500/10" : "border-red-400/50 bg-red-500/10"),
                        revealed && !picked && correct && "border-emerald-400/50 bg-emerald-500/10",
                        revealed && !picked && !correct && "border-border/40 opacity-50"
                      )}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-semibold">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {revealed && picked && st?.isCorrect && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                      {revealed && picked && !st?.isCorrect && <XCircle className="h-5 w-5 text-red-400" />}
                    </button>
                  );
                })}
              </div>

              {answered && st && !st.skipped && st.isCorrect === true && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> Correct
                  {typeof st.correctIndex === "number" && st.correctIndex !== st.selectedIndex && (
                    <span className="text-emerald-200/70">
                      · answer {String.fromCharCode(65 + st.correctIndex)}
                    </span>
                  )}
                </div>
              )}
              {answered && st && st.skipped && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                  <Flag className="h-4 w-4 shrink-0" /> Skipped — rescheduled soon
                </div>
              )}
              {answered && st && !st.skipped && st.isCorrect === false && (
                <div className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  <XCircle className="h-4 w-4 shrink-0" /> Incorrect — answer{" "}
                  {typeof st.correctIndex === "number" ? String.fromCharCode(65 + st.correctIndex) : "unlisted"}
                </div>
              )}
              {answered && q.explanation && (
                <div className="rounded-xl bg-white/5 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">Explanation · </span>
                  {q.explanation}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" size="sm" disabled={answered || submitting} onClick={onSkip}>
                  <SkipForward className="h-4 w-4" /> Skip
                </Button>
                {answered && index < questions.length - 1 && (
                  <Button size="sm" onClick={() => setIndex((i) => i + 1)}>
                    Next <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
                {answered && index === questions.length - 1 && (
                  <Button size="sm" onClick={finish}>
                    Finish session <Trophy className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}