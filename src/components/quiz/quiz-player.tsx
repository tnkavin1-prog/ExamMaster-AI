"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Clock, ChevronLeft, ChevronRight, Loader2, Flag } from "lucide-react";
import { toast } from "sonner";
import { startAttempt, submitAttempt } from "@/server/actions/quiz";
import { QUESTION_TYPE_LABEL } from "@/lib/quiz-meta";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface PlayerQuestion {
  id: string;
  type: string;
  text: string;
  options: string[];
}

export function QuizPlayer({
  quizId,
  title,
  difficulty,
  questions,
}: {
  quizId: string;
  title: string;
  difficulty: string;
  questions: PlayerQuestion[];
}) {
  const router = useRouter();
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [seconds, setSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Create the attempt on mount.
  useEffect(() => {
    let active = true;
    startAttempt(quizId).then((res) => {
      if (!active) return;
      if (res.ok && res.data) setAttemptId(res.data.attemptId);
      else toast.error("Could not start the quiz.");
    });
    return () => {
      active = false;
    };
  }, [quizId]);

  // Timer.
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const q = questions[index];
  const answeredCount = Object.keys(answers).length;

  function choose(optionIndex: number) {
    setAnswers((prev) => ({ ...prev, [q.id]: optionIndex }));
  }

  async function finish() {
    if (!attemptId) {
      toast.error("Quiz not ready yet.");
      return;
    }
    setSubmitting(true);
    const res = await submitAttempt({
      quizId,
      attemptId,
      timeSpentSeconds: seconds,
      answers: questions.map((qq) => ({
        questionId: qq.id,
        selectedIndex: answers[qq.id] ?? null,
        timeSpentSeconds: 0,
      })),
    });
    setSubmitting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    router.push(`/quiz/${quizId}/result?attempt=${attemptId}`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline">{difficulty}</Badge>
            <span>{answeredCount}/{questions.length} answered</span>
          </div>
        </div>
        <Badge variant="secondary" className="gap-1 text-sm">
          <Clock className="h-4 w-4" /> {formatDuration(seconds)}
        </Badge>
      </div>

      {/* Progress dots */}
      <div className="flex flex-wrap gap-1.5">
        {questions.map((qq, i) => (
          <button
            key={qq.id}
            onClick={() => setIndex(i)}
            className={cn(
              "h-7 w-7 rounded-md text-xs font-medium transition-colors",
              i === index
                ? "bg-primary text-primary-foreground"
                : answers[qq.id] !== undefined
                ? "bg-primary/20 text-primary"
                : "bg-muted text-muted-foreground hover:bg-accent"
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {/* Question */}
      <motion.div key={q.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{QUESTION_TYPE_LABEL[q.type] ?? q.type}</Badge>
              <span className="text-sm text-muted-foreground">Question {index + 1}</span>
            </div>
            <p className="whitespace-pre-wrap text-lg font-medium">{q.text}</p>

            <div className="space-y-2">
              {q.options.map((opt, i) => {
                const selected = answers[q.id] === i;
                return (
                  <button
                    key={i}
                    onClick={() => choose(i)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border p-3 text-left text-sm transition-colors",
                      selected ? "border-primary bg-primary/10" : "hover:bg-accent"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                        selected ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"
                      )}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>

        {index < questions.length - 1 ? (
          <Button onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={finish} disabled={submitting || !attemptId}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            Submit quiz
          </Button>
        )}
      </div>

      {index === questions.length - 1 && answeredCount < questions.length && (
        <p className="text-center text-xs text-muted-foreground">
          {questions.length - answeredCount} unanswered — you can still submit.
        </p>
      )}
    </div>
  );
}
