"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Trophy,
  RotateCcw,
  ArrowLeft,
  Lightbulb,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SceneFigure } from "./scene-figure";
import { generateTestSet, randomSeed, type QuestionInstance, type Band } from "@/lib/reasoning/client";
import { localize } from "@/reasoning/engine/types";
import { recordReasoningAttempt } from "@/server/actions/reasoning";

const OPTION_KEYS = ["A", "B", "C", "D", "E"];
const COUNT = 25;
// SSC-style marking: +2 for correct, −0.5 for wrong, 0 for skipped.
const MARK_CORRECT = 2;
const MARK_WRONG = -0.5;
const MAX_MARKS = COUNT * MARK_CORRECT;

export function ReasoningTest({
  generatorIds,
  band,
  onExit,
}: {
  generatorIds: string[];
  band: Band;
  onExit: () => void;
}) {
  const seedRef = useRef<number>(randomSeed());
  const [questions, setQuestions] = useState<QuestionInstance[]>([]);
  useEffect(() => {
    generateTestSet({ generatorIds, band, count: COUNT, seed: seedRef.current }).then(setQuestions);
  }, [generatorIds, band]);

  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>(() => Array(COUNT).fill(null));
  const [submitted, setSubmitted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);

  // Count-up timer until submitted.
  useEffect(() => {
    if (submitted) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [submitted]);

  const q = questions[idx];
  const answeredCount = answers.filter((a) => a != null).length;

  const choose = useCallback(
    (optId: string) => {
      if (submitted) return;
      setAnswers((prev) => {
        const next = [...prev];
        next[idx] = next[idx] === optId ? null : optId;
        return next;
      });
    },
    [idx, submitted],
  );

  const go = useCallback((d: number) => setIdx((i) => Math.max(0, Math.min(COUNT - 1, i + d))), []);

  const submit = useCallback(async () => {
    setSubmitted(true);
    // Persist every answered question (server re-derives correctness from seed).
    const perQ = Math.round((elapsed * 1000) / Math.max(1, answeredCount));
    await Promise.allSettled(
      questions.map((qq, i) =>
        answers[i] == null
          ? Promise.resolve()
          : recordReasoningAttempt({ generatorId: qq.generatorId, seed: qq.seed, selectedId: answers[i], timeMs: perQ }),
      ),
    );
  }, [questions, answers, elapsed, answeredCount]);

  // Keyboard
  useEffect(() => {
    if (submitted) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toUpperCase();
      const oi = OPTION_KEYS.indexOf(k);
      if (oi >= 0 && oi < (q?.options?.length ?? 0)) choose(q!.options![oi].id);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, choose, go, submitted]);

  if (submitted && reviewIdx == null) {
    return (
      <ResultsScreen
        questions={questions}
        answers={answers}
        elapsed={elapsed}
        band={band}
        onReview={(i) => setReviewIdx(i)}
        onRetry={onExit}
      />
    );
  }

  if (submitted && reviewIdx != null) {
    return (
      <ReviewQuestion
        q={questions[reviewIdx]}
        picked={answers[reviewIdx]}
        index={reviewIdx}
        total={COUNT}
        onBack={() => setReviewIdx(null)}
        onNav={(d) => setReviewIdx((r) => (r == null ? r : Math.max(0, Math.min(COUNT - 1, r + d))))}
      />
    );
  }

  // ---- Taking the test ----
  if (!q) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center text-muted-foreground">
          <div className="mb-2 text-2xl">⏳</div>
          <p>Loading questions...</p>
        </div>
      </div>
    );
  }

  const isFigural = q.options.some((o) => o.scene) ?? false;
  return (
    <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-[1fr_220px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="outline">Question {idx + 1} / {COUNT}</Badge>
            <Badge className={bandColor(band)}>{band.toUpperCase()}</Badge>
            <Badge variant="outline" className="gap-1 text-red-600 dark:text-red-400" title="Correct +2, Wrong −0.5">
              <AlertTriangle className="h-3.5 w-3.5" /> +2 / −0.5
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
              <Clock className="h-4 w-4" /> {fmt(elapsed)}
            </span>
            <Button variant="ghost" size="sm" onClick={onExit}>Quit</Button>
          </div>
        </div>

        <Card>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <p className="text-base font-medium leading-relaxed">{localize(q.prompt)}</p>
              <Badge variant="secondary" className="shrink-0 text-xs">{q.topic}</Badge>
            </div>

            {q.stem && (
              <div className="flex justify-center rounded-xl border bg-muted/30 p-4">
                <SceneFigure scene={q.stem} className="h-40 w-40 sm:h-48 sm:w-48" />
              </div>
            )}

            <div className={cn("grid gap-3", isFigural ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1 sm:grid-cols-2")}>
              {(q?.options ?? []).map((o, i) => {
                const picked = answers[idx] === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => choose(o.id)}
                    aria-label={`Option ${OPTION_KEYS[i]}`}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      isFigural && "flex-col",
                      picked ? "border-primary bg-primary/10 ring-1 ring-primary/30" : "border-border hover:border-primary/50 hover:bg-accent",
                    )}
                  >
                    <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-bold", picked && "border-primary bg-primary text-primary-foreground")}>
                      {OPTION_KEYS[i]}
                    </span>
                    {o.scene ? <SceneFigure scene={o.scene} className="h-24 w-24" /> : <span className="text-sm font-medium">{localize(o.text!)}</span>}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={() => go(-1)} disabled={idx === 0} className="gap-1">
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              {idx < COUNT - 1 ? (
                <Button size="sm" onClick={() => go(1)} className="gap-1">
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button size="sm" onClick={submit} className="gap-1 bg-emerald-600 hover:bg-emerald-700">
                  <Flag className="h-4 w-4" /> Submit test
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Palette */}
      <aside className="space-y-3">
        <Card>
          <CardContent className="space-y-3 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Answered {answeredCount}/{COUNT}
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-md border text-xs font-semibold transition-colors",
                    i === idx && "ring-2 ring-primary",
                    answers[i] != null ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:bg-accent",
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <Button onClick={submit} className="w-full gap-1 bg-emerald-600 hover:bg-emerald-700" size="sm">
              <Flag className="h-4 w-4" /> Submit
            </Button>
            {answeredCount < COUNT && (
              <p className="text-center text-[11px] text-muted-foreground">{COUNT - answeredCount} unanswered</p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

function ResultsScreen({
  questions,
  answers,
  elapsed,
  band,
  onReview,
  onRetry,
}: {
  questions: QuestionInstance[];
  answers: (string | null)[];
  elapsed: number;
  band: Band;
  onReview: (i: number) => void;
  onRetry: () => void;
}) {
  const correct = questions.reduce((s, q, i) => s + (answers[i] === q.correctOptionId ? 1 : 0), 0);
  const attempted = answers.filter((a) => a != null).length;
  const wrong = attempted - correct;
  const skipped = questions.length - attempted;
  const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
  // SSC-style net score with negative marking.
  const marks = correct * MARK_CORRECT + wrong * MARK_WRONG;
  const marksStr = Number.isInteger(marks) ? String(marks) : marks.toFixed(1);

  // Per-topic breakdown
  const byTopic = new Map<string, { c: number; t: number }>();
  questions.forEach((q, i) => {
    const e = byTopic.get(q.topic) ?? { c: 0, t: 0 };
    e.t++;
    if (answers[i] === q.correctOptionId) e.c++;
    byTopic.set(q.topic, e);
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card className="overflow-hidden border-primary/20">
        <CardContent className="space-y-4 p-6 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-500 text-white shadow-glow">
            <Trophy className="h-8 w-8" />
          </span>
          <div>
            <p className="text-4xl font-bold">
              {marksStr}
              <span className="text-xl text-muted-foreground"> / {MAX_MARKS}</span>
            </p>
            <p className="text-sm text-muted-foreground">Marks (with negative marking) · {correct}/{questions.length} correct</p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <Metric label="Correct (+2)" value={`${correct}`} />
            <Metric label="Wrong (−0.5)" value={`${wrong}`} />
            <Metric label="Skipped (0)" value={`${skipped}`} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <Metric label="Accuracy" value={`${accuracy}%`} />
            <Metric label="Time" value={fmt(elapsed)} />
          </div>
          <div className="flex items-center justify-center gap-2">
            <Badge className={bandColor(band)}>{band.toUpperCase()} difficulty</Badge>
            <Badge variant="outline" className="gap-1 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-3.5 w-3.5" /> +2 / −0.5 marking
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2.5 p-5">
          <p className="text-sm font-semibold">Topic breakdown</p>
          {[...byTopic.entries()].sort((a, b) => a[1].c / a[1].t - b[1].c / b[1].t).map(([topic, e]) => {
            const m = Math.round((e.c / e.t) * 100);
            return (
              <div key={topic}>
                <div className="flex items-center justify-between text-xs">
                  <span>{topic}</span>
                  <span className="text-muted-foreground">{e.c}/{e.t}</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", m >= 75 ? "bg-emerald-500" : m >= 50 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${m}%` }} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 p-5">
          <p className="text-sm font-semibold">Review answers</p>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {questions.map((q, i) => {
              const ok = answers[i] === q.correctOptionId;
              const skipped = answers[i] == null;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onReview(i)}
                  title={`Q${i + 1}: ${skipped ? "skipped" : ok ? "correct" : "wrong"}`}
                  className={cn(
                    "flex h-9 w-full items-center justify-center rounded-md border text-xs font-semibold",
                    skipped ? "border-border text-muted-foreground" : ok ? "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "border-red-500 bg-red-500/15 text-red-600 dark:text-red-400",
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center gap-3">
        <Button onClick={onRetry} className="gap-1">
          <RotateCcw className="h-4 w-4" /> New test
        </Button>
      </div>
    </div>
  );
}

function ReviewQuestion({
  q,
  picked,
  index,
  total,
  onBack,
  onNav,
}: {
  q: QuestionInstance;
  picked: string | null;
  index: number;
  total: number;
  onBack: () => void;
  onNav: (d: number) => void;
}) {
  if (!q) return null;

  const isFigural = q.options.some((o) => o.scene) ?? false;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
          <ArrowLeft className="h-4 w-4" /> Back to results
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => onNav(-1)} disabled={index === 0}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm text-muted-foreground">Q{index + 1}/{total}</span>
          <Button variant="outline" size="icon" onClick={() => onNav(1)} disabled={index === total - 1}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-5 p-5 sm:p-6">
          <p className="text-base font-medium leading-relaxed">{localize(q.prompt)}</p>
          {q?.stem && (
            <div className="flex justify-center rounded-xl border bg-muted/30 p-4">
              <SceneFigure scene={q.stem} className="h-40 w-40 sm:h-48 sm:w-48" />
            </div>
          )}
          <div className={cn("grid gap-3", isFigural ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1 sm:grid-cols-2")}>
            {(q?.options ?? []).map((o, i) => {
              const isCorrect = o.id === q.correctOptionId;
              const isPicked = picked === o.id;
              const state = isCorrect ? "correct" : isPicked ? "wrong" : "idle";
              return (
                <div
                  key={o.id}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl border-2 p-3",
                    isFigural && "flex-col",
                    state === "correct" && "border-emerald-500 bg-emerald-500/10",
                    state === "wrong" && "border-red-500 bg-red-500/10",
                    state === "idle" && "border-border",
                  )}
                >
                  <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-bold", state === "correct" && "border-emerald-500 bg-emerald-500 text-white", state === "wrong" && "border-red-500 bg-red-500 text-white")}>
                    {isCorrect ? <Check className="h-4 w-4" /> : isPicked ? <X className="h-4 w-4" /> : OPTION_KEYS[i]}
                  </span>
                  {o.scene ? <SceneFigure scene={o.scene} className="h-24 w-24" /> : <span className="text-sm font-medium">{localize(o.text!)}</span>}
                </div>
              );
            })}
          </div>
          {picked == null && <p className="text-xs text-amber-600 dark:text-amber-400">You skipped this question.</p>}
        </CardContent>
      </Card>

      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Lightbulb className="h-5 w-5 text-amber-500" /> Explanation
          </div>
          <p className="text-sm leading-relaxed">{localize(q.explanation)}</p>
          {q.solutionTrace.length > 0 && (
            <ol className="space-y-1.5 border-l-2 border-primary/30 pl-4 text-sm text-muted-foreground">
              {q.solutionTrace.map((s, i) => (
                <li key={i}>{localize(s.text)}</li>
              ))}
            </ol>
          )}
          {q.shortcut && (
            <p className="rounded-lg bg-amber-500/10 p-3 text-sm">
              <span className="font-semibold text-amber-600 dark:text-amber-400">⚡ Shortcut: </span>
              {localize(q.shortcut)}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-3">
      <p className="text-lg font-bold tabular-nums">{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function bandColor(band: Band): string {
  switch (band) {
    case "easy":
      return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
    case "medium":
      return "bg-amber-500/15 text-amber-600 dark:text-amber-400";
    case "hard":
      return "bg-red-500/15 text-red-600 dark:text-red-400";
    default:
      return "bg-primary/15 text-primary";
  }
}
