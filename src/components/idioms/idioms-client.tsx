"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Brain,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Check,
  X,
  Trophy,
  Clock,
  RotateCcw,
  Sparkles,
  Layers,
  CalendarDays,
  ArrowRight,
  Target,
  AlertTriangle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { IDIOMS, type Idiom } from "@/data/idioms-data";
import {
  useIdiomsStore,
  getIdiomsForDay,
  getLearnedIds,
  getMaxDay,
  getDayForIdiom,
} from "@/stores/idioms";

const EMOJI_LIST = [
  "📚", "💡", "🎯", "🚀", "💪", "🧠", "⭐", "🔥", "💎", "🌈",
  "🎨", "🎭", "⚡", "🌟", "💫", "🎪", "🎯", "🏆", "👑", "💡",
];

function getEmoji(id: number, list: string[] = EMOJI_LIST): string {
  const idx = (id - 1) % list.length;
  return list[idx];
}

const TAG_COLORS: Record<string, string> = {
  SSC: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Banking: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  RRB: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  CPRI: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

function IdiomCard({ idiom, index }: { idiom: Idiom; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className="premium-card overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-col sm:flex-row">
            <div className="flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10 p-6 sm:w-32">
              <span className="text-5xl">{getEmoji(idiom.id)}</span>
            </div>
            <div className="flex-1 space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold">#{idiom.id} — {idiom.idiom}</h3>
                <div className="flex flex-wrap gap-1">
                  {idiom.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className={cn("text-[10px]", TAG_COLORS[tag])}>
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{idiom.meaning}</p>
              <div className="rounded-lg bg-accent/30 px-3 py-2">
                <p className="text-xs italic text-muted-foreground">
                  <span className="font-semibold text-foreground not-italic">Hinglish:</span> {idiom.hinglish}
                </p>
              </div>
              <div className="rounded-lg border border-border/40 px-3 py-2">
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Example:</span> "{idiom.example}"
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <BookOpen className="h-3 w-3" />
                <span>Day {getDayForIdiom(idiom.id)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ────────────── Daily Idioms Tab ────────────── */

function DailyIdioms() {
  const { currentDay, setIdiomDay } = useIdiomsStore();
  const maxDay = getMaxDay();

  const todayIdioms = useMemo(() => getIdiomsForDay(currentDay), [currentDay]);
  const isComplete = currentDay > maxDay;

  const goPrev = () => setIdiomDay(currentDay - 1);
  const goNext = () => setIdiomDay(currentDay + 1);
  const goToday = () => {
    const start = new Date(0);
    const now = new Date();
    const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    setIdiomDay(Math.min(Math.max(diff + 1, 1), maxDay));
  };

  const [jumpInput, setJumpInput] = useState("");

  if (isComplete) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
        >
          <Trophy className="h-20 w-20 text-amber-400" />
        </motion.div>
        <h2 className="text-3xl font-bold">🎉 Mission Complete!</h2>
        <p className="text-muted-foreground">You've learned all 300 idioms across 75 days.</p>
        <Button variant="outline" onClick={goToday}>
          <RefreshCw className="h-4 w-4" /> Celebrate your achievement
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold">Day {currentDay} of {maxDay}</h2>
          <p className="text-sm text-muted-foreground">
            {((currentDay / maxDay) * 100).toFixed(0)}% complete
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="glass" size="icon" onClick={goPrev} disabled={currentDay <= 1}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToday}>Today</Button>
          <Button variant="glass" size="icon" onClick={goNext} disabled={currentDay >= maxDay}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-1">
            <Input
              className="h-9 w-16 text-center text-xs"
              placeholder="#"
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value.replace(/\D/, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && jumpInput) {
                  setIdiomDay(Math.max(1, Math.min(maxDay, parseInt(jumpInput))));
                  setJumpInput("");
                }
              }}
            />
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => {
              if (jumpInput) {
                setIdiomDay(Math.max(1, Math.min(maxDay, parseInt(jumpInput))));
                setJumpInput("");
              }
            }}>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <Progress value={(currentDay / maxDay) * 100} className="h-2" />

      <div className="grid gap-6">
        {todayIdioms.map((idiom, i) => (
          <IdiomCard key={idiom.id} idiom={idiom} index={i} />
        ))}
      </div>
    </div>
  );
}

/* ────────────── Quiz Tab ────────────── */

type QuizMode = "meaning-match" | "fill-idiom" | "sentence-usage" | "mixed";
type PoolFilter = "all" | "recent" | "weak";

const MODE_LABELS: Record<QuizMode, string> = {
  "meaning-match": "Meaning Match",
  "fill-idiom": "Fill the Idiom",
  "sentence-usage": "Sentence Usage",
  mixed: "Mixed",
};

interface QuizQuestion {
  idiom: Idiom;
  type: QuizMode;
  options: string[];
  correctIndex: number;
}

const POOL_OPTIONS: { value: PoolFilter; label: string }[] = [
  { value: "all", label: "All Learned" },
  { value: "recent", label: "Last 3 Days" },
  { value: "weak", label: "Weak Areas" },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateQuestions(
  pool: Idiom[],
  mode: QuizMode,
  count: number
): QuizQuestion[] {
  const selected = shuffle(pool).slice(0, count);
  return selected.map((idiom) => {
    const type = mode === "mixed" ? shuffle(["meaning-match", "fill-idiom", "sentence-usage"] as QuizMode[])[0] : mode;
    let options: string[] = [];
    let correctIndex = 0;

    if (type === "meaning-match") {
      const correct = idiom.meaning;
      const others = shuffle(IDIOMS.filter((i) => i.id !== idiom.id)).slice(0, 3).map((i) => i.meaning);
      options = shuffle([correct, ...others]);
      correctIndex = options.indexOf(correct);
    } else if (type === "fill-idiom") {
      const parts = idiom.idiom.split(" ");
      const wordIdx = Math.floor(parts.length / 2);
      const correct = parts[wordIdx];
      parts[wordIdx] = "________";
      options = shuffle([correct, ...shuffle(IDIOMS).slice(0, 3).map((i) => i.idiom.split(" ")[Math.floor(Math.random() * i.idiom.split(" ").length)])]);
      correctIndex = options.indexOf(correct);
    } else {
      options = shuffle([idiom.idiom, ...shuffle(IDIOMS.filter((i) => i.id !== idiom.id)).slice(0, 3).map((i) => i.idiom)]);
      correctIndex = options.indexOf(idiom.idiom);
    }

    return { idiom, type, options, correctIndex };
  });
}

function QuizView() {
  const { progress, recordAnswer, addQuizRecord } = useIdiomsStore();

  const [quizMode, setQuizMode] = useState<QuizMode>("meaning-match");
  const [poolFilter, setPoolFilter] = useState<PoolFilter>("all");
  const [questionCount, setQuestionCount] = useState(10);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [startTime, setStartTime] = useState(0);

  const learnedIds = useMemo(() => getLearnedIds(progress), [progress]);

  const pool = useMemo(() => {
    let base = IDIOMS.filter((i) => learnedIds.includes(i.id));
    if (poolFilter === "recent") {
      const currentDay = useIdiomsStore.getState().currentDay;
      const recentStart = Math.max(1, currentDay - 3);
      base = IDIOMS.filter((i) => getDayForIdiom(i.id) >= recentStart && getDayForIdiom(i.id) <= currentDay);
    } else if (poolFilter === "weak") {
      base = IDIOMS.filter((i) => {
        const pr = progress[i.id];
        return pr && pr.wrong > pr.correct;
      });
    }
    return base;
  }, [learnedIds, poolFilter]);

  const startQuiz = useCallback(() => {
    const qs = generateQuestions(pool, quizMode, Math.min(questionCount, pool.length));
    setQuestions(qs);
    setCurrentIdx(0);
    setSelected(null);
    setShowResult(false);
    setScore(0);
    setFinished(false);
    setStartTime(Date.now());
  }, [pool, quizMode, questionCount]);

  const current = questions?.[currentIdx];

  const handleAnswer = (idx: number) => {
    if (showResult) return;
    setSelected(idx);
    setShowResult(true);
    const isCorrect = idx === current?.correctIndex;
    if (isCorrect) setScore((s) => s + 1);
    recordAnswer(current!.idiom.id, isCorrect);
  };

  const nextQuestion = () => {
    if (currentIdx < questions!.length - 1) {
      setCurrentIdx((i) => i + 1);
      setSelected(null);
      setShowResult(false);
    } else {
      setFinished(true);
      addQuizRecord({
        date: new Date().toISOString(),
        score,
        total: questions!.length,
        mode: quizMode,
      });
    }
  };

  if (finished && questions) {
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);
    const mins = Math.floor(timeTaken / 60);
    const secs = timeTaken % 60;
    const pct = Math.round((score / questions.length) * 100);
    const missed = questions.filter((q, i) => {
      return i < currentIdx ? true : false;
    }).filter((_, i) => {
      return false;
    });

    return (
      <div className="space-y-6 py-8 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
          <div className="relative mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5">
            <span className="text-3xl font-bold text-primary">{pct}%</span>
          </div>
        </motion.div>
        <h2 className="text-2xl font-bold">Quiz Complete!</h2>
        <p className="text-muted-foreground">
          {score}/{questions.length} correct
        </p>
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" /> {mins}m {secs}s
        </p>
        <div className="flex justify-center gap-3">
          <Button onClick={startQuiz}>
            <RotateCcw className="h-4 w-4" /> Retry
          </Button>
          <Button variant="outline" onClick={() => setQuestions(null)}>
            Back to setup
          </Button>
        </div>
      </div>
    );
  }

  if (!questions) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="space-y-5 p-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Quiz Mode</label>
              <Select value={quizMode} onValueChange={(v) => setQuizMode(v as QuizMode)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(MODE_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Idiom Pool</label>
              <Select value={poolFilter} onValueChange={(v) => setPoolFilter(v as PoolFilter)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {POOL_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label} ({o.value === "all" ? learnedIds.length : pool.length})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {poolFilter === "weak" && pool.length === 0 && (
                <p className="flex items-center gap-1 text-xs text-amber-400">
                  <AlertTriangle className="h-3 w-3" /> No weak areas found — keep quizzing!
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Questions (max {pool.length})</label>
              <Select value={String(questionCount)} onValueChange={(v) => setQuestionCount(parseInt(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 15, 20].filter((n) => n <= pool.length).map((n) => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button className="w-full" size="lg" onClick={startQuiz} disabled={pool.length === 0}>
              <Brain className="h-4 w-4" /> Start Quiz
            </Button>
            {pool.length === 0 && (
              <p className="text-xs text-muted-foreground text-center">
                No idioms learned yet. Start with the Daily Idioms tab!
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Target className="h-3 w-3" /> {currentIdx + 1}/{questions.length}
          </Badge>
          <span className="text-xs text-muted-foreground">Score: {score}</span>
        </div>
        <Badge variant="secondary">{MODE_LABELS[current!.type]}</Badge>
      </div>

      <Progress value={((currentIdx + 1) / questions.length) * 100} className="h-1.5" />

      <Card className={cn(
        "transition-all duration-300",
        showResult && selected === current?.correctIndex && "ring-2 ring-emerald-500/50",
        showResult && selected !== current?.correctIndex && "ring-2 ring-red-500/50",
      )}>
        <CardContent className="space-y-4 p-6">
          {current!.type === "meaning-match" && (
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Select the correct meaning:</p>
              <p className="text-lg font-bold">{current!.idiom.idiom}</p>
            </div>
          )}
          {current!.type === "fill-idiom" && (
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Select the missing word:</p>
              <p className="text-lg font-bold">
                {current!.idiom.idiom.split(" ").map((w, i) =>
                  i === Math.floor(current!.idiom.idiom.split(" ").length / 2) ? "________" : w
                ).join(" ")}
              </p>
            </div>
          )}
          {current!.type === "sentence-usage" && (
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Select the correct idiom for this meaning:</p>
              <p className="text-sm">{current!.idiom.meaning}</p>
            </div>
          )}

          <Separator />

          <div className="grid gap-2">
            {current!.options.map((opt, i) => {
              let variant: "outline" | "default" | "secondary" = "outline";
              if (showResult) {
                if (i === current!.correctIndex) variant = "default";
                else if (i === selected) variant = "secondary";
              }
              return (
                <Button
                  key={i}
                  variant={variant}
                  className={cn(
                    "h-auto justify-start py-3 text-left text-sm",
                    showResult && i === current!.correctIndex && "border-emerald-500/50 bg-emerald-500/10 text-emerald-300",
                    showResult && i === selected && i !== current!.correctIndex && "border-red-500/50 bg-red-500/10 text-red-300",
                  )}
                  onClick={() => handleAnswer(i)}
                  disabled={showResult}
                >
                  {showResult && i === current!.correctIndex && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                  {showResult && i === selected && i !== current!.correctIndex && <X className="h-4 w-4 shrink-0 text-red-400" />}
                  {opt}
                </Button>
              );
            })}
          </div>

          {showResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <Separator />
              <div className="rounded-lg bg-accent/30 p-3">
                <p className="text-xs font-semibold text-foreground">{current!.idiom.idiom}</p>
                <p className="text-xs text-muted-foreground mt-1">{current!.idiom.meaning}</p>
                <p className="text-xs text-muted-foreground mt-1 italic">"{current!.idiom.example}"</p>
              </div>
              <Button className="w-full" onClick={nextQuestion}>
                {currentIdx < questions.length - 1 ? "Next Question" : "See Results"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* ────────────── Progress Tab ────────────── */

function ProgressDashboard() {
  const { currentDay, progress, quizHistory, setIdiomDay, resetAll } = useIdiomsStore();
  const maxDay = getMaxDay();

  const totalLearned = getLearnedIds(progress).length;
  const totalQuizzes = quizHistory.length;
  const avgScore = quizHistory.length > 0
    ? Math.round(quizHistory.reduce((s, r) => s + (r.score / r.total) * 100, 0) / quizHistory.length)
    : 0;

  const streak = useMemo(() => {
    if (quizHistory.length === 0) return 0;
    let count = 0;
    const dates = [...new Set(quizHistory.map((r) => r.date.split("T")[0]))].sort().reverse();
    const today = new Date().toISOString().split("T")[0];
    let expected = today;
    for (const d of dates) {
      if (d === expected) { count++; expected = new Date(new Date(expected).getTime() - 86400000).toISOString().split("T")[0]; }
      else break;
    }
    return count;
  }, [quizHistory]);

  const topWeak = useMemo(() => {
    const entries = Object.values(progress)
      .filter((p) => p.correct + p.wrong > 0)
      .map((p) => {
        const idiom = IDIOMS.find((i) => i.id === p.idiomId);
        return { ...p, accuracy: p.correct / (p.correct + p.wrong), idiom };
      })
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 5);
    return entries;
  }, [progress]);

  const topStrong = useMemo(() => {
    const entries = Object.values(progress)
      .filter((p) => p.correct + p.wrong >= 2)
      .map((p) => {
        const idiom = IDIOMS.find((i) => i.id === p.idiomId);
        return { ...p, accuracy: p.correct / (p.correct + p.wrong), idiom };
      })
      .sort((a, b) => b.accuracy - a.accuracy)
      .slice(0, 5);
    return entries;
  }, [progress]);

  const [showReset, setShowReset] = useState(false);
  const [setDayInput, setSetDayInput] = useState("");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Learned", value: totalLearned, icon: BookOpen, tint: "text-indigo-400" },
          { label: "Quizzes", value: totalQuizzes, icon: Layers, tint: "text-amber-400" },
          { label: "Avg Score", value: `${avgScore}%`, icon: Trophy, tint: "text-emerald-400" },
          { label: "Streak", value: `${streak}d`, icon: FlameIcon, tint: "text-rose-400" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <s.icon className={`h-8 w-8 ${s.tint}`} />
              <div>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-emerald-400" /> Strongest Idioms
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {topStrong.length === 0 ? (
              <p className="text-xs text-muted-foreground">Keep quizzing to find your strengths!</p>
            ) : (
              topStrong.map((s) => (
                <div key={s.idiomId} className="flex items-center justify-between rounded-lg bg-accent/20 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{s.idiom?.idiom}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{s.idiom?.meaning}</p>
                  </div>
                  <Badge variant="success" className="ml-2 shrink-0">
                    {Math.round(s.accuracy * 100)}%
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-amber-400" /> Weakest Idioms
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {topWeak.length === 0 ? (
              <p className="text-xs text-muted-foreground">No weak areas — great job!</p>
            ) : (
              topWeak.map((s) => (
                <div key={s.idiomId} className="flex items-center justify-between rounded-lg bg-accent/20 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{s.idiom?.idiom}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{s.idiom?.meaning}</p>
                  </div>
                  <Badge variant="destructive" className="ml-2 shrink-0">
                    {Math.round(s.accuracy * 100)}%
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* 75-day calendar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <CalendarDays className="h-4 w-4" /> 75-Day Journey
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: maxDay }, (_, i) => i + 1).map((day) => {
              const isCurrent = day === currentDay;
              const isComplete = day < currentDay;
              const isLocked = day > currentDay;
              return (
                <button
                  key={day}
                  onClick={() => setIdiomDay(day)}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-medium transition-all",
                    isCurrent && "bg-primary text-primary-foreground shadow-glow scale-110",
                    isComplete && "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20",
                    isLocked && "bg-accent/10 text-muted-foreground/30",
                  )}
                  title={`Day ${day}`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <RotateCcw className="h-4 w-4" /> Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-0">
          <div className="flex items-center gap-2">
            <Input
              className="h-9 w-20 text-center"
              placeholder="Day #"
              value={setDayInput}
              onChange={(e) => setSetDayInput(e.target.value.replace(/\D/, ""))}
            />
            <Button variant="outline" size="sm" onClick={() => {
              if (setDayInput) setIdiomDay(Math.max(1, Math.min(maxDay, parseInt(setDayInput))));
              setSetDayInput("");
            }}>
              Set Day
            </Button>
          </div>
          {!showReset ? (
            <Button variant="destructive" size="sm" onClick={() => setShowReset(true)}>
              Reset All Progress
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <p className="text-xs text-red-400">Are you sure?</p>
              <Button variant="destructive" size="sm" onClick={() => { resetAll(); setShowReset(false); }}>
                Yes, Reset
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowReset(false)}>
                Cancel
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FlameIcon(props: React.ComponentProps<typeof Trophy>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  );
}

/* ────────────── Main Export ────────────── */

export function IdiomsClient() {
  return (
    <Tabs defaultValue="daily" variant="pill" className="mx-auto max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Idioms Mastery</h1>
        <p className="text-muted-foreground">
          300 frequency-ranked idioms for SSC CGL, RRB, Banking & CPRI exams
        </p>
      </div>

      <TabsList>
        <TabsTrigger value="daily">
          <BookOpen className="h-4 w-4" /> Daily Idioms
        </TabsTrigger>
        <TabsTrigger value="quiz">
          <Brain className="h-4 w-4" /> Quiz
        </TabsTrigger>
        <TabsTrigger value="progress">
          <BarChart3 className="h-4 w-4" /> Progress
        </TabsTrigger>
      </TabsList>

      <TabsContent value="daily">
        <DailyIdioms />
      </TabsContent>
      <TabsContent value="quiz">
        <QuizView />
      </TabsContent>
      <TabsContent value="progress">
        <ProgressDashboard />
      </TabsContent>
    </Tabs>
  );
}
