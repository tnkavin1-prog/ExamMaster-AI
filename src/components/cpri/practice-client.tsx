// ============================================================================
// CPRI GA Engine — Practice Engine (client)
// Question stream, answer submission, explanations, bookmark & report.
// ============================================================================

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bookmark, Flag, ChevronLeft, ChevronRight, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { submitAnswer, skipQuestion, toggleCpriBookmark, reportQuestion } from "@/server/actions/cpri-ga";
import { difficultyBadgeCls, difficultyLabel } from "@/lib/cpri/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface KPInfo {
  id: string;
  title: string;
  coreFact: string;
  topicName: string | null;
  moduleId: string;
}

interface PracticeQuestion {
  id: string;
  text: string;
  options: string[];
  difficulty: string;
  questionType: string;
  sourceType: string;
  explanation: string | null;
  whyOthersWrong: string[] | null;
  knowledgePoint: KPInfo;
  attempted: boolean;
  lastCorrect: boolean | null;
  attemptCount: number;
  bookmarked: boolean;
}

interface FetchParams {
  count: string | null;
  moduleId: string | null;
  topicId: string | null;
  difficulty: string | null;
  scope: string | null;
}

function scopeLabel(scope: string | null) {
  switch (scope) {
    case "new": return "New questions";
    case "weak": return "Weak questions";
    case "incorrect": return "Incorrect questions";
    case "bookmarked": return "Bookmarked";
    case "unattempted": return "Unattempted";
    case "attempted": return "Previously attempted";
    case "pyq": return "PYQ / Exam-pattern";
    default: return "All questions";
  }
}

export function PracticeClient({ initialParams }: { initialParams: FetchParams }) {
  const params = useSearchParams();
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<Record<string, { correct: boolean; correctIndex: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("AMBIGUOUS");
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const questionStart = useRef(Date.now());

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSelected(null);
    setSubmitted({});
    setIndex(0);
    try {
      const qs = new URLSearchParams();
      const count = params.get("count") ?? initialParams.count ?? "25";
      qs.set("count", count);
      for (const key of ["moduleId", "topicId", "difficulty", "scope"] as const) {
        const v = params.get(key) ?? initialParams[key];
        if (v) qs.set(key, String(v));
      }
      const res = await fetch(`/api/cpri/practice?${qs.toString()}`);
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setQuestions(data.questions ?? []);
        if (data.questions?.length === 0) setError("No questions match these filters yet. Try another filter.");
      }
    } catch {
      setError("Failed to load questions. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [params, initialParams]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  useEffect(() => {
    questionStart.current = Date.now();
  }, [index]);

  const q = questions[index];
  const feedback = q ? submitted[q.id] : undefined;

  const timeSpent = () => Math.min(3600, Math.max(0, Math.round((Date.now() - questionStart.current) / 1000)));

  const handleSelect = (i: number) => {
    if (feedback || !q) return;
    setSelected(i);
  };

  const handleSubmit = async () => {
    if (!q || selected === null || feedback) return;
    const res = await submitAnswer({
      questionId: q.id,
      selectedIndex: selected,
      timeSpentSeconds: timeSpent(),
      mode: "PRACTICE",
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const correct = res.data!.isCorrect;
    setSubmitted((prev) => ({
      ...prev,
      [q.id]: { correct, correctIndex: res.data!.correctIndex },
    }));
    if (correct) {
      toast.success("Correct.");
    } else {
      toast.error("Incorrect. Read the explanation.");
    }
  };

  const handleSkip = async () => {
    if (!q) return;
    await skipQuestion({ questionId: q.id, timeSpentSeconds: timeSpent(), mode: "PRACTICE" });
    setSubmitted((prev) => ({ ...prev, [q.id]: { correct: false, correctIndex: -1 } }));
  };

  const handleNext = () => {
    if (index < questions.length - 1) {
      setIndex(index + 1);
    } else {
      toast.success("Question set complete.");
    }
  };

  const handleBookmark = async () => {
    if (!q) return;
    const res = await toggleCpriBookmark({ targetType: "QUESTION", targetId: q.id });
    if (res.ok) {
      const next = !bookmarks[q.id];
      setBookmarks((prev) => ({ ...prev, [q.id]: next }));
      toast.success(next ? "Bookmarked." : "Bookmark removed.");
    }
  };

  const handleReport = async () => {
    if (!q) return;
    const res = await reportQuestion({ questionId: q.id, reason: reportReason as never });
    if (res.ok) {
      toast.success("Reported. Admins will review.");
      setReportOpen(false);
    } else {
      toast.error(res.error);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={fetchQuestions}>Reload</Button>
        </CardContent>
      </Card>
    );
  }

  if (!q) return null;

  const correctIndex = feedback?.correctIndex ?? -1;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Progress header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">
            {scopeLabel(params.get("scope") ?? initialParams.scope)}
          </p>
          <p className="text-xs text-muted-foreground">
            Question {index + 1} of {questions.length}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={difficultyBadgeCls(q.difficulty)}>
            {difficultyLabel(q.difficulty)}
          </Badge>
          {q.knowledgePoint.topicName && (
            <Badge variant="secondary">{q.knowledgePoint.topicName}</Badge>
          )}
          {q.sourceType === "OFFICIAL_PYQ" && (
            <Badge variant="destructive" className="bg-green-600/15 text-green-600 hover:bg-green-600/20">
              Actual PYQ
            </Badge>
          )}
          {q.sourceType === "PYQ_BASED" && (
            <Badge variant="outline" className="border-amber-500/30 text-amber-500">
              PYQ-based
            </Badge>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((index + 1) / questions.length) * 100}%` }}
        />
      </div>

      <Card>
        <CardContent className="space-y-5 p-6">
          <p className="text-base font-medium leading-relaxed sm:text-lg">{q.text}</p>

          <div className="space-y-2.5">
            {q.options.map((opt, i) => {
              const isCorrectOpt = feedback && i === correctIndex && correctIndex >= 0;
              const isSelected = selected === i;
              const wasWrongPick = feedback && selected === i && !feedback.correct;
              return (
                <button
                  key={i}
                  disabled={!!feedback}
                  onClick={() => handleSelect(i)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all",
                    "border-white/10 bg-white/5 hover:border-primary/40 hover:bg-white/10",
                    isSelected && !feedback && "border-primary/60 bg-primary/10",
                    isCorrectOpt && "border-green-500/60 bg-green-500/10",
                    wasWrongPick && "border-red-500/60 bg-red-500/10",
                    feedback && "opacity-80"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold",
                      isCorrectOpt ? "bg-green-500/20 text-green-500" : "bg-white/10"
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="pt-0.5">{opt}</span>
                  {isCorrectOpt && <span className="ml-auto text-xs font-semibold text-green-500">✓</span>}
                  {wasWrongPick && <span className="ml-auto text-xs font-semibold text-red-500">✗</span>}
                </button>
              );
            })}
          </div>

          {/* Explanation */}
          {feedback && (
            <div
              className={cn(
                "space-y-3 rounded-xl border p-4 text-sm",
                feedback.correct ? "border-green-500/25 bg-green-500/5" : "border-red-500/25 bg-red-500/5"
              )}
            >
              <p className={cn("font-semibold", feedback.correct ? "text-green-500" : "text-red-500")}>
                {feedback.correct ? "Correct!" : "Incorrect."}
              </p>
              {q.explanation && <p className="leading-relaxed">{q.explanation}</p>}
              {q.whyOthersWrong && q.whyOthersWrong.some(Boolean) && (
                <div className="space-y-1 text-muted-foreground">
                  <p className="text-xs font-semibold uppercase tracking-wider">Why others are wrong</p>
                  {q.whyOthersWrong.map((w, i) => w && <p key={i}>• {w}</p>)}
                </div>
              )}
              <div className="rounded-lg bg-white/5 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Knowledge point: {q.knowledgePoint.title}
                </p>
                <p className="mt-1 leading-relaxed">{q.knowledgePoint.coreFact}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!feedback ? (
              <>
                <Button onClick={handleSubmit} disabled={selected === null}>
                  {selected !== null ? "Submit Answer" : "Select an option"}
                </Button>
                <Button variant="ghost" onClick={handleSkip}>
                  <SkipForward className="mr-1.5 h-4 w-4" /> Skip
                </Button>
              </>
            ) : (
              <Button onClick={handleNext}>
                {index < questions.length - 1 ? (
                  <>
                    Next <ChevronRight className="ml-1.5 h-4 w-4" />
                  </>
                ) : (
                  "Finish Set"
                )}
              </Button>
            )}

            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBookmark}
                title="Bookmark"
                className={bookmarks[q.id] ? "text-amber-500" : ""}
              >
                <Bookmark className={cn("h-4 w-4", bookmarks[q.id] && "fill-amber-500")} />
              </Button>

              <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" title="Report question">
                    <Flag className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Report question</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
                    >
                      <option value="WRONG_ANSWER">Wrong answer</option>
                      <option value="WRONG_EXPLANATION">Wrong explanation</option>
                      <option value="AMBIGUOUS">Ambiguous</option>
                      <option value="DUPLICATE">Duplicate</option>
                      <option value="OUTDATED">Outdated</option>
                      <option value="TYPO">Typographical error</option>
                      <option value="POOR_QUESTION">Poor question</option>
                      <option value="SOURCE_ISSUE">Source issue</option>
                    </select>
                    <Button onClick={handleReport} className="w-full">
                      Submit report
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Prev / Next navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setIndex(Math.max(0, index - 1))}
          disabled={index === 0}
        >
          <ChevronLeft className="mr-1.5 h-4 w-4" /> Previous
        </Button>
        <span className="text-xs text-muted-foreground">
          {q.attemptCount > 0
            ? `Attempted ${q.attemptCount}× · last ${q.lastCorrect ? "correct" : "wrong"}`
            : "New question"}
        </span>
        <Button
          variant="outline"
          onClick={() => setIndex(Math.min(questions.length - 1, index + 1))}
          disabled={index === questions.length - 1}
        >
          Next <ChevronRight className="ml-1.5 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}