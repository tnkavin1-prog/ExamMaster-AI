"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Lightbulb,
  BookOpen,
  AlertTriangle,
  Brain,
  Trophy,
  RotateCcw,
} from "lucide-react";
import { QUESTION_TYPE_LABEL } from "@/lib/quiz-meta";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface ResultQuestion {
  id: string;
  type: string;
  text: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number | null;
  explanation: string | null;
  relatedConcept: string | null;
  additionalFacts: string | null;
  memoryTrick: string | null;
  commonMistakes: string | null;
}

export function QuizResult({
  quizId,
  title,
  correct,
  total,
  accuracy,
  xpEarned,
  questions,
}: {
  quizId: string;
  title: string;
  correct: number;
  total: number;
  accuracy: number;
  xpEarned: number;
  questions: ResultQuestion[];
}) {
  const grade =
    accuracy >= 80 ? "Excellent!" : accuracy >= 60 ? "Good job!" : accuracy >= 40 ? "Keep practising" : "Review & retry";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Score summary */}
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-primary/10 to-violet-500/10 p-6 text-center">
            <Trophy className="mx-auto h-10 w-10 text-amber-500" />
            <h1 className="mt-2 text-2xl font-bold">{grade}</h1>
            <p className="text-muted-foreground">{title}</p>
            <div className="mt-4 flex items-center justify-center gap-6">
              <Stat label="Score" value={`${correct}/${total}`} />
              <Stat label="Accuracy" value={`${Math.round(accuracy)}%`} />
              <Stat label="XP earned" value={`+${xpEarned}`} />
            </div>
            <div className="mt-5 flex justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/quiz">
                  <RotateCcw className="h-4 w-4" /> Back to quizzes
                </Link>
              </Button>
              <Button asChild>
                <Link href={`/quiz/${quizId}`}>Retake</Link>
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Per-question review + explanation engine */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Review & explanations</h2>
        {questions.map((q, i) => {
          const isCorrect = q.selectedIndex === q.correctIndex;
          const skipped = q.selectedIndex === null;
          return (
            <Card key={q.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center gap-2">
                  {skipped ? (
                    <MinusCircle className="h-5 w-5 text-muted-foreground" />
                  ) : isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <Badge variant="secondary">{QUESTION_TYPE_LABEL[q.type] ?? q.type}</Badge>
                  <span className="text-sm text-muted-foreground">Q{i + 1}</span>
                </div>

                <p className="whitespace-pre-wrap font-medium">{q.text}</p>

                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const isAnswer = oi === q.correctIndex;
                    const isPicked = oi === q.selectedIndex;
                    return (
                      <div
                        key={oi}
                        className={cn(
                          "flex items-center gap-2 rounded-md border p-2 text-sm",
                          isAnswer && "border-emerald-500 bg-emerald-500/10",
                          isPicked && !isAnswer && "border-red-500 bg-red-500/10"
                        )}
                      >
                        <span className="font-semibold">{String.fromCharCode(65 + oi)}.</span>
                        <span className="flex-1">{opt}</span>
                        {isAnswer && <Badge variant="success">Correct</Badge>}
                        {isPicked && !isAnswer && <Badge variant="destructive">Your answer</Badge>}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation engine */}
                <div className="space-y-2 rounded-lg bg-muted/40 p-3 text-sm">
                  {q.explanation && (
                    <Block icon={BookOpen} label="Explanation" tint="text-sky-500">
                      {q.explanation}
                    </Block>
                  )}
                  {q.relatedConcept && (
                    <Block icon={Brain} label="Related concept" tint="text-violet-500">
                      {q.relatedConcept}
                    </Block>
                  )}
                  {q.additionalFacts && (
                    <Block icon={Lightbulb} label="Exam fact" tint="text-amber-500">
                      {q.additionalFacts}
                    </Block>
                  )}
                  {q.memoryTrick && (
                    <Block icon={Brain} label="Memory trick" tint="text-emerald-500">
                      {q.memoryTrick}
                    </Block>
                  )}
                  {q.commonMistakes && (
                    <Block icon={AlertTriangle} label="Common mistake" tint="text-red-500">
                      {q.commonMistakes}
                    </Block>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Block({
  icon: Icon,
  label,
  tint,
  children,
}: {
  icon: typeof BookOpen;
  label: string;
  tint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-2">
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tint)} />
      <p>
        <span className="font-medium">{label}: </span>
        {children}
      </p>
    </div>
  );
}
