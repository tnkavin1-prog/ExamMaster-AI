// ============================================================================
// CPRI GA Engine - Mock Test (client)
// GA Mini (25) / Standard (50) / Full (100) + CPRI Simulation (100, 4 sections).
// Competitive Exam Sidebar Question Palette (1-100 jump navigation) & Untimed Mode.
// Negative marking -0.25.
// ============================================================================

"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  CheckCircle2,
  Bookmark,
  RotateCcw,
  HelpCircle,
  Send,
  ChevronLeft,
  ChevronRight,
  Eye,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { submitAnswer, skipQuestion } from "@/server/actions/cpri-ga";
import { difficultyBadgeCls, difficultyLabel } from "@/lib/cpri/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface MockQuestion {
  id: string;
  text: string;
  options: string[];
  difficulty: string;
  sourceType: string;
  explanation: string | null;
  sectionCode?: string;
  knowledgePoint: { id: string; title: string; coreFact: string; topicName: string | null };
}

interface MockConfig {
  count: number;
  label: string;
  description: string;
  negativePerWrong: number;
  marksPerCorrect: number;
}

const MOCKS: Record<string, MockConfig> = {
  mini: {
    count: 25,
    label: "GA Mini Mock",
    description: "25 questions - quick GA check",
    negativePerWrong: 0.25,
    marksPerCorrect: 1,
  },
  standard: {
    count: 50,
    label: "GA Standard Mock",
    description: "50 questions - half exam GA",
    negativePerWrong: 0.25,
    marksPerCorrect: 1,
  },
  full: {
    count: 100,
    label: "GA Full Mock",
    description: "100 questions - full exam GA",
    negativePerWrong: 0.25,
    marksPerCorrect: 1,
  },
  simulation: {
    count: 100,
    label: "CPRI Simulation",
    description: "100 questions - 25 per section (Reasoning, GA, Quant, English)",
    negativePerWrong: 0.25,
    marksPerCorrect: 1,
  },
};

const SECTION_NAMES: Record<string, string> = {
  ALL: "All Questions",
  REASONING: "General Intelligence & Reasoning",
  GA: "General Awareness",
  QUANT: "Quantitative Aptitude",
  ENGLISH: "English Language & Comprehension",
};

interface MockResultData {
  correct: number;
  wrong: number;
  skipped: number;
  score: number;
  maxScore: number;
  sectionScores: Record<string, { correct: number; wrong: number; skipped: number; score: number }>;
}

export function MockClient() {
  const router = useRouter();
  const [stage, setStage] = useState<"select" | "running" | "result">("select");
  const [config, setConfig] = useState<MockConfig>(MOCKS.mini);
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));
  const [activeSectionFilter, setActiveSectionFilter] = useState<string>("ALL");
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [result, setResult] = useState<MockResultData | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const startTime = useRef(Date.now());
  const correctness = useRef<Record<string, boolean>>({});

  const loadMock = useCallback(async (key: string) => {
    const cfg = MOCKS[key];
    setConfig(cfg);
    const countParam = cfg.count;
    try {
      const res = await fetch(`/api/cpri/practice?count=${countParam}&scope=random`);
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
        return;
      }
      let qs: MockQuestion[] = data.questions ?? [];
      if (qs.length < 25) {
        toast.error("Not enough questions yet for a full mock. Content is being prepared.");
        return;
      }
      if (key === "simulation") {
        qs = qs.slice(0, 100).map((q: MockQuestion, i: number) => ({
          ...q,
          sectionCode: i < 25 ? "REASONING" : i < 50 ? "GA" : i < 75 ? "QUANT" : "ENGLISH",
        }));
      }
      setQuestions(qs);
      setAnswers({});
      setMarked(new Set());
      setVisited(new Set([0]));
      setSelected(null);
      setIndex(0);
      setActiveSectionFilter("ALL");
      correctness.current = {};
      startTime.current = Date.now();
      setStage("running");
    } catch {
      toast.error("Failed to load mock questions.");
    }
  }, []);

  const q = questions[index];
  const answeredCount = Object.keys(answers).length;
  const markedCount = marked.size;
  const visitedCount = visited.size;
  const notAnsweredCount = Array.from(visited).filter((idx) => {
    const qu = questions[idx];
    return qu && !(qu.id in answers);
  }).length;
  const notVisitedCount = Math.max(0, questions.length - visitedCount);

  const persistAnswer = async (questionId: string, ans: number | undefined) => {
    if (ans === undefined) {
      await skipQuestion({ questionId, mode: "MOCK" });
    } else {
      const res = await submitAnswer({
        questionId,
        selectedIndex: ans,
        mode: "MOCK",
        timeSpentSeconds: Math.max(1, Math.round((Date.now() - startTime.current) / 1000 / (questions.length || 1))),
      });
      if (res.ok && res.data) {
        correctness.current[questionId] = res.data.isCorrect;
      }
    }
  };

  const finalizeMock = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setConfirmSubmitOpen(false);

    // Persist any answers or skips
    for (const qu of questions) {
      const ans = answers[qu.id];
      if (ans !== undefined && !(qu.id in correctness.current)) {
        await persistAnswer(qu.id, ans);
      } else if (ans === undefined) {
        await skipQuestion({ questionId: qu.id, mode: "MOCK" });
      }
    }

    let correct = 0, wrong = 0, skipped = 0, score = 0;
    const sectionScores: Record<string, { correct: number; wrong: number; skipped: number; score: number }> = {};

    for (const qu of questions) {
      const isCorrect = correctness.current[qu.id];
      const sectionKey = qu.sectionCode ?? "GA";
      const cur = sectionScores[sectionKey] ?? { correct: 0, wrong: 0, skipped: 0, score: 0 };
      if (isCorrect === undefined) {
        skipped++;
        cur.skipped++;
      } else if (isCorrect) {
        correct++;
        cur.correct++;
        score += config.marksPerCorrect;
        cur.score += config.marksPerCorrect;
      } else {
        wrong++;
        cur.wrong++;
        score -= config.negativePerWrong;
        cur.score -= config.negativePerWrong;
      }
      sectionScores[sectionKey] = cur;
    }

    const maxScore = questions.length * config.marksPerCorrect;
    setResult({
      correct,
      wrong,
      skipped,
      score: Math.round(score * 100) / 100,
      maxScore,
      sectionScores,
    });
    setStage("result");
    setSubmitting(false);
  }, [questions, answers, config, submitting]);

  const handleSelect = (i: number) => {
    if (!q) return;
    setSelected(i);
    setAnswers((prev) => ({ ...prev, [q.id]: i }));
  };

  const handleClearResponse = () => {
    if (!q) return;
    setSelected(null);
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[q.id];
      return copy;
    });
    delete correctness.current[q.id];
  };

  const handleToggleMark = () => {
    if (!q) return;
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(q.id)) {
        next.delete(q.id);
      } else {
        next.add(q.id);
      }
      return next;
    });
  };

  const jumpToQuestion = async (targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    if (q) {
      const currentAns = answers[q.id];
      await persistAnswer(q.id, currentAns);
    }
    setVisited((prev) => new Set([...prev, targetIndex]));
    setIndex(targetIndex);
    setSelected(answers[questions[targetIndex]?.id] ?? null);
  };

  const handleNext = async () => {
    if (!q) return;
    const currentQ = q;
    const ans = answers[currentQ.id];
    await persistAnswer(currentQ.id, ans);
    if (index < questions.length - 1) {
      jumpToQuestion(index + 1);
    } else {
      setConfirmSubmitOpen(true);
    }
  };

  const handlePrev = () => {
    if (index > 0) {
      jumpToQuestion(index - 1);
    }
  };

  // Section list for tabs in sidebar
  const availableSections = Array.from(
    new Set(questions.map((qu) => qu.sectionCode).filter(Boolean) as string[])
  );

  const filteredQuestionIndices = questions
    .map((qu, i) => ({ qu, i }))
    .filter(({ qu }) => {
      if (activeSectionFilter === "ALL") return true;
      return qu.sectionCode === activeSectionFilter;
    });

  if (stage === "select") {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">CPRI General Awareness Quiz Engine</h2>
          <p className="text-sm text-muted-foreground">
            Select your mock mode. Practice untimed with full CBT question palette navigation (1 to 100 questions).
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {Object.entries(MOCKS).map(([key, cfg]) => (
            <Card key={key} className="transition-all hover:border-primary/50 hover:shadow-lg bg-card/60 backdrop-blur">
              <CardContent className="p-6 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg">{cfg.label}</h3>
                    <Badge variant="secondary" className="font-semibold">{cfg.count} Questions</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{cfg.description}</p>
                  
                  <div className="mt-4 space-y-1.5 rounded-lg bg-white/5 p-3 text-xs text-muted-foreground border border-white/5">
                    <div className="flex items-center justify-between">
                      <span>Marking Scheme:</span>
                      <span className="font-medium text-foreground">+{cfg.marksPerCorrect} / -{cfg.negativePerWrong}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Navigation:</span>
                      <span className="font-medium text-primary">1-{cfg.count} Interactive Sidebar Palette</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Timer:</span>
                      <span className="font-medium text-emerald-400">Untimed / Self-Paced</span>
                    </div>
                  </div>
                </div>

                <Button className="mt-5 w-full font-semibold shadow-md" onClick={() => loadMock(key)}>
                  <Play className="mr-2 h-4 w-4 fill-current" /> Start Mock Test
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Questions are generated and sampled dynamically using AI: CPRI relevance first, syllabus weightage, and difficulty spread.
        </p>
      </div>
    );
  }

  if (stage === "result" && result) {
    const accuracy = result.correct + result.wrong > 0
      ? Math.round((result.correct / (result.correct + result.wrong)) * 100)
      : 0;

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Card className="border-primary/20 bg-card/80 backdrop-blur">
          <CardContent className="space-y-6 p-8 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="text-2xl font-bold">Mock Exam Completed</h2>
            <p className="text-sm text-muted-foreground">
              {config.label} • {questions.length} Questions Reviewed
            </p>

            <div className="mx-auto grid max-w-lg grid-cols-3 gap-3">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                <p className="text-2xl font-bold text-emerald-400">{result.correct}</p>
                <p className="text-xs text-muted-foreground font-medium mt-1">Correct</p>
              </div>
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4">
                <p className="text-2xl font-bold text-rose-400">{result.wrong}</p>
                <p className="text-xs text-muted-foreground font-medium mt-1">Wrong</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-2xl font-bold text-muted-foreground">{result.skipped}</p>
                <p className="text-xs text-muted-foreground font-medium mt-1">Skipped</p>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 py-4 px-6 max-w-md mx-auto">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Final Score</p>
              <p className={cn("text-4xl font-extrabold tracking-tight", result.score >= 0 ? "text-primary" : "text-rose-500")}>
                {result.score} <span className="text-xl font-normal text-muted-foreground">/ {result.maxScore}</span>
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Accuracy: <span className="font-semibold text-foreground">{accuracy}%</span> (Negative marking applied: -{config.negativePerWrong})
              </p>
            </div>

            {Object.keys(result.sectionScores).length > 1 && (
              <div className="space-y-2 text-left max-w-lg mx-auto">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Sectional Breakdown
                </p>
                {Object.entries(result.sectionScores).map(([sec, s]) => (
                  <div key={sec} className="flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-3 py-2 text-sm">
                    <span className="font-medium">{SECTION_NAMES[sec] ?? sec}</span>
                    <span className="tabular-nums text-xs">
                      <span className="text-emerald-400 font-semibold">{s.correct}✓</span>{" "}
                      <span className="text-rose-400 font-semibold">{s.wrong}✗</span>{" "}
                      <span className="text-muted-foreground">{s.skipped}-</span>
                      <span className="ml-3 font-bold text-foreground text-sm">{s.score} pts</span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button onClick={() => setStage("select")}>Take Another Mock</Button>
              <Button variant="outline" onClick={() => router.push("/cpri-ga/practice?scope=weak")}>
                Practice Weak Areas
              </Button>
              <Button variant="ghost" onClick={() => router.push("/cpri-ga/analytics")}>
                View Analytics
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!q) {
    return <p className="py-20 text-center text-muted-foreground">Loading mock questions...</p>;
  }

  const isCurrentAnswered = q.id in answers;
  const isCurrentMarked = marked.has(q.id);

  return (
    <div className="space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-card/60 p-4 backdrop-blur">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold sm:text-lg">{config.label}</h2>
            <Badge variant="outline" className="text-xs border-primary/40 text-primary">
              CBT Simulation
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Question <span className="font-semibold text-foreground">{index + 1}</span> of {questions.length} • CPRI Pattern
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="default"
            size="sm"
            className="font-semibold shadow-sm bg-emerald-600 hover:bg-emerald-500 text-white"
            onClick={() => setConfirmSubmitOpen(true)}
            disabled={submitting}
          >
            <Send className="mr-1.5 h-3.5 w-3.5" />
            Submit Test
          </Button>
        </div>
      </div>

      {/* Main Grid: Question View (Left) + Question Palette Sidebar (Right) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT / CENTER: Active Question Card */}
        <div className="lg:col-span-8 space-y-4">
          <Card className="border-white/10 bg-card/80 backdrop-blur shadow-md">
            <CardContent className="space-y-6 p-5 sm:p-7">
              {/* Question Meta header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                    Q{index + 1}
                  </span>
                  {q.sectionCode && (
                    <Badge variant="secondary" className="font-medium text-xs">
                      {SECTION_NAMES[q.sectionCode] ?? q.sectionCode}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={difficultyBadgeCls(q.difficulty)}>
                    {difficultyLabel(q.difficulty)}
                  </Badge>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    +{config.marksPerCorrect} / -{config.negativePerWrong}
                  </span>
                </div>
              </div>

              {/* Question Text */}
              <div className="text-base font-medium leading-relaxed sm:text-lg text-foreground/95">
                {q.text}
              </div>

              {/* Options */}
              <div className="space-y-3 pt-2">
                {q.options.map((opt, i) => {
                  const isSelected = selected === i;
                  return (
                    <button
                      key={i}
                      onClick={() => handleSelect(i)}
                      className={cn(
                        "flex w-full items-start gap-3.5 rounded-xl border p-4 text-left text-sm transition-all duration-150",
                        isSelected
                          ? "border-primary bg-primary/15 font-medium shadow-sm ring-1 ring-primary/40"
                          : "border-white/10 bg-white/5 hover:border-primary/40 hover:bg-white/[0.08]"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-white/10 text-muted-foreground"
                        )}
                      >
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleToggleMark}
                    className={cn(
                      "text-xs transition-colors",
                      isCurrentMarked
                        ? "border-purple-500 bg-purple-500/20 text-purple-300"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Bookmark className={cn("mr-1.5 h-3.5 w-3.5", isCurrentMarked && "fill-current")} />
                    {isCurrentMarked ? "Marked for Review" : "Mark for Review"}
                  </Button>

                  {isCurrentAnswered && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearResponse}
                      className="text-xs text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                      Clear Response
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrev}
                    disabled={index === 0}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                  </Button>

                  <Button
                    size="sm"
                    onClick={handleNext}
                    className="font-medium"
                  >
                    {index < questions.length - 1 ? (
                      <>
                        Save & Next <ChevronRight className="ml-1 h-4 w-4" />
                      </>
                    ) : (
                      "Finish Test"
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT SIDEBAR: Competitive Exam Question Palette (1 to 100 Grid) */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="border-white/10 bg-card/80 backdrop-blur sticky top-4">
            <CardHeader className="p-4 pb-3 border-b border-white/10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  Question Palette
                </CardTitle>
                <Badge variant="outline" className="text-xs font-mono">
                  {questions.length} Questions
                </Badge>
              </div>

              {/* Status Summary Counters */}
              <div className="grid grid-cols-2 gap-2 pt-3 text-[11px]">
                <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-emerald-400 font-medium">Answered:</span>
                  <span className="ml-auto font-bold text-emerald-300">{answeredCount}</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-purple-500/10 border border-purple-500/20 px-2.5 py-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-purple-500 shrink-0" />
                  <span className="text-purple-400 font-medium">Review:</span>
                  <span className="ml-auto font-bold text-purple-300">{markedCount}</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 border border-rose-500/20 px-2.5 py-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-rose-400 font-medium">Not Answered:</span>
                  <span className="ml-auto font-bold text-rose-300">{notAnsweredCount}</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-2.5 py-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/30 shrink-0" />
                  <span className="text-muted-foreground font-medium">Not Visited:</span>
                  <span className="ml-auto font-bold text-muted-foreground">{notVisitedCount}</span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-4">
              {/* Optional Section Filters if test has sections */}
              {availableSections.length > 1 && (
                <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
                  <button
                    onClick={() => setActiveSectionFilter("ALL")}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      activeSectionFilter === "ALL"
                        ? "bg-primary text-primary-foreground"
                        : "bg-white/5 text-muted-foreground hover:bg-white/10"
                    )}
                  >
                    All ({questions.length})
                  </button>
                  {availableSections.map((sec) => (
                    <button
                      key={sec}
                      onClick={() => setActiveSectionFilter(sec)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                        activeSectionFilter === sec
                          ? "bg-primary text-primary-foreground"
                          : "bg-white/5 text-muted-foreground hover:bg-white/10"
                      )}
                    >
                      {sec}
                    </button>
                  ))}
                </div>
              )}

              {/* 1 to 100 Question Grid */}
              <div className="max-h-[380px] overflow-y-auto pr-1">
                <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-5 gap-2">
                  {filteredQuestionIndices.map(({ qu, i }) => {
                    const isAnswered = qu.id in answers;
                    const isMarked = marked.has(qu.id);
                    const isVisited = visited.has(i);
                    const isCurrent = i === index;

                    let btnCls = "bg-white/5 text-muted-foreground border-white/10 hover:bg-white/10";

                    if (isAnswered && isMarked) {
                      btnCls = "bg-purple-600 text-white font-bold border-emerald-400 border-2";
                    } else if (isMarked) {
                      btnCls = "bg-purple-600 hover:bg-purple-500 text-white font-bold border-purple-400";
                    } else if (isAnswered) {
                      btnCls = "bg-emerald-600 hover:bg-emerald-500 text-white font-bold border-emerald-400";
                    } else if (isVisited) {
                      btnCls = "bg-rose-600/80 hover:bg-rose-600 text-white font-semibold border-rose-500/50";
                    }

                    return (
                      <button
                        key={qu.id}
                        onClick={() => jumpToQuestion(i)}
                        title={`Question ${i + 1}${qu.sectionCode ? ` - ${qu.sectionCode}` : ""}`}
                        className={cn(
                          "relative flex h-10 w-full items-center justify-center rounded-lg border text-xs font-semibold transition-all duration-150",
                          btnCls,
                          isCurrent && "ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 z-10 shadow-md"
                        )}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit Test Button */}
              <div className="border-t border-white/10 pt-3">
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md"
                  onClick={() => setConfirmSubmitOpen(true)}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Submit Examination
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Submit Confirmation Dialog */}
      <Dialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
        <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur border-white/15">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-primary" />
              Submit Examination?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to end and submit your CPRI mock test?
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-2 py-3 text-center text-xs">
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-2.5">
              <p className="text-xl font-bold text-emerald-400">{answeredCount}</p>
              <p className="text-muted-foreground mt-0.5">Answered</p>
            </div>
            <div className="rounded-lg bg-purple-500/10 border border-purple-500/20 p-2.5">
              <p className="text-xl font-bold text-purple-400">{markedCount}</p>
              <p className="text-muted-foreground mt-0.5">Marked</p>
            </div>
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-2.5">
              <p className="text-xl font-bold text-rose-400">{questions.length - answeredCount}</p>
              <p className="text-muted-foreground mt-0.5">Unanswered</p>
            </div>
          </div>

          <DialogFooter className="flex gap-2 sm:justify-between">
            <Button variant="outline" onClick={() => setConfirmSubmitOpen(false)}>
              Continue Test
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              onClick={() => finalizeMock()}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Yes, Submit Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}