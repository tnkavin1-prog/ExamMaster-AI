"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  Check,
  X,
  ChevronRight,
  Lightbulb,
  Target,
  Sparkles,
  Keyboard,
  Flame,
  TrendingUp,
  Loader2,
  Gauge,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SceneFigure } from "./scene-figure";
import { ReasoningTest } from "./reasoning-test";
import {
  topicGroups,
  nextQuestion,
  selectNext,
  emptyAbility,
  randomSeed,
  type QuestionInstance,
  type TopicGroup,
  type AbilityState,
  type Band,
} from "@/lib/reasoning/client";
import { localize } from "@/reasoning/engine/types";
import { recordReasoningAttempt, getReasoningProfile } from "@/server/actions/reasoning";

type Mode = "practice" | "test";
const BANDS: { id: Band; label: string; hint: string }[] = [
  { id: "easy", label: "Easy", hint: "Warm-up · single-step" },
  { id: "medium", label: "Medium", hint: "Exam standard" },
  { id: "hard", label: "Hard", hint: "Tough · multi-step" },
  { id: "mixed", label: "Mixed", hint: "Full range" },
];

const OPTION_KEYS = ["A", "B", "C", "D", "E"];

interface Stats {
  answered: number;
  correct: number;
  streak: number;
  bestStreak: number;
}
const ZERO: Stats = { answered: 0, correct: 0, streak: 0, bestStreak: 0 };

interface Mastery {
  mastery: number;
  attempts: number;
  accuracy: number;
}
type MasteryMap = Record<string, Mastery>;

interface ProfileMeta {
  dayStreak: number;
  today: number;
  weakest: string[];
}

export function ReasoningQuiz() {
  const groups = useMemo(() => topicGroups(), []);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [adaptive, setAdaptive] = useState(true);
  const [mode, setMode] = useState<Mode>("practice");
  const [band, setBand] = useState<Band>("mixed");
  const [testActive, setTestActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState<QuestionInstance | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [stats, setStats] = useState<Stats>(ZERO);
  const [mastery, setMastery] = useState<MasteryMap>({});
  const [meta, setMeta] = useState<ProfileMeta>({ dayStreak: 0, today: 0, weakest: [] });
  const [lastXp, setLastXp] = useState<number | null>(null);

  const abilityRef = useRef<AbilityState>(emptyAbility());
  const stepRef = useRef(0);
  const startedAt = useRef(0);

  const activeGeneratorIds = useMemo(() => {
    const ids: string[] = [];
    for (const g of groups) if (selected.size === 0 || selected.has(g.topic)) ids.push(...g.generatorIds);
    return ids;
  }, [groups, selected]);

  const produce = useCallback(async (): Promise<QuestionInstance> => {
    const ids = activeGeneratorIds;
    if (adaptive && ids.length > 0) {
      const sel = await selectNext({ ability: abilityRef.current, allowedGeneratorIds: ids, step: stepRef.current, seed: randomSeed() });
      abilityRef.current.lastSeen[sel.topic] = stepRef.current;
      stepRef.current += 1;
      return sel.instance;
    }
    stepRef.current += 1;
    return nextQuestion(ids);
  }, [activeGeneratorIds, adaptive]);

  const loadNext = useCallback(() => {
    produce().then(setQ);
    setPicked(null);
    setRevealed(false);
    setLastXp(null);
    startedAt.current = Date.now();
  }, [produce]);

  const start = useCallback(async () => {
    setLoading(true);
    const res = await getReasoningProfile();
    const ab = emptyAbility();
    const m: MasteryMap = {};
    if (res.ok) {
      for (const a of res.data.abilities) {
        ab.theta[a.topic] = a.theta;
        ab.attempts[a.topic] = a.attempts;
        ab.lastSeen[a.topic] = 0;
        m[a.topic] = { mastery: a.mastery, attempts: a.attempts, accuracy: a.accuracy };
      }
      setMeta({ dayStreak: res.data.currentStreak, today: res.data.todayCount, weakest: res.data.weakestTopics });
    }
    abilityRef.current = ab;
    stepRef.current = 0;
    setMastery(m);
    setStats(ZERO);
    setPlaying(true);
    setLoading(false);
    loadNext();
  }, [loadNext]);

  const submit = useCallback(async () => {
    if (!q || picked == null || revealed) return;
    const correct = picked === q.correctOptionId;
    setRevealed(true);
    setStats((s) => {
      const streak = correct ? s.streak + 1 : 0;
      return {
        answered: s.answered + 1,
        correct: s.correct + (correct ? 1 : 0),
        streak,
        bestStreak: Math.max(s.bestStreak, streak),
      };
    });

    // Persist + update ability (authoritative, server re-derives from seed).
    const timeMs = Date.now() - startedAt.current;
    try {
      const res = await recordReasoningAttempt({ generatorId: q.generatorId, seed: q.seed, selectedId: picked, timeMs });
      if (res.ok) {
        const t = q.topic;
        abilityRef.current.theta[t] = res.data.theta;
        abilityRef.current.attempts[t] = (abilityRef.current.attempts[t] ?? 0) + 1;
        setLastXp(res.data.xpEarned);
        setMastery((prev) => {
          const cur = prev[t] ?? { mastery: 0, attempts: 0, accuracy: 0 };
          const attempts = cur.attempts + 1;
          const correctCount = Math.round((cur.accuracy / 100) * cur.attempts) + (correct ? 1 : 0);
          return { ...prev, [t]: { mastery: res.data.mastery, attempts, accuracy: Math.round((correctCount / attempts) * 100) } };
        });
        setMeta((p) => ({ ...p, today: p.today + 1 }));
      }
    } catch {
      /* offline / not signed in — local stats still work */
    }
  }, [q, picked, revealed]);

  // Keyboard: A–E select, Enter submit/next.
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (!q) return;
      const idx = OPTION_KEYS.indexOf(e.key.toUpperCase());
      if (idx >= 0 && idx < q.options.length) {
        if (!revealed) setPicked(q.options[idx].id);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (revealed) loadNext();
        else if (picked != null) submit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, q, revealed, picked, submit, loadNext]);

  if (testActive) {
    return (
      <ReasoningTest
        generatorIds={activeGeneratorIds}
        band={band}
        onExit={() => setTestActive(false)}
      />
    );
  }

  if (!playing) {
    return (
      <TopicPicker
        groups={groups}
        selected={selected}
        setSelected={setSelected}
        adaptive={adaptive}
        setAdaptive={setAdaptive}
        mode={mode}
        setMode={setMode}
        band={band}
        setBand={setBand}
        onStart={() => {
          if (mode === "test") setTestActive(true);
          else start();
        }}
        loading={loading}
      />
    );
  }

  if (!q) return null;
  const accuracy = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const isFigural = q.options.some((o) => o.scene);
  const topMastery = Object.entries(mastery)
    .filter(([, m]) => m.attempts > 0)
    .sort((a, b) => a[1].mastery - b[1].mastery)
    .slice(0, 5);

  return (
    <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-[1fr_260px]">
      <div className="space-y-4">
        {/* Stat bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <Target className="h-3.5 w-3.5" /> {q.topic}
            </Badge>
            <Badge variant="secondary">{q.subtopic}</Badge>
            <Badge className={levelColor(q.level)}>{q.level}</Badge>
            {adaptive && (
              <Badge variant="outline" className="gap-1 text-primary">
                <Gauge className="h-3.5 w-3.5" /> Adaptive
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Check className="h-4 w-4 text-emerald-500" />
              {stats.correct}/{stats.answered} ({accuracy}%)
            </span>
            <span className="flex items-center gap-1">
              <Sparkles className="h-4 w-4 text-amber-500" />
              {stats.streak}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setPlaying(false)}>
              Exit
            </Button>
          </div>
        </div>

        <Card className="overflow-hidden">
          <CardContent className="space-y-5 p-5 sm:p-6">
            <p className="text-base font-medium leading-relaxed">{localize(q.prompt)}</p>

            {q.stem && (
              <div className="flex justify-center rounded-xl border bg-muted/30 p-4">
                <SceneFigure scene={q.stem} className="h-40 w-40 sm:h-48 sm:w-48" />
              </div>
            )}

            <div className={cn("grid gap-3", isFigural ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1 sm:grid-cols-2")}>
              {q.options.map((o, i) => {
                const isPicked = picked === o.id;
                const isCorrect = o.id === q.correctOptionId;
                const state = revealed
                  ? isCorrect
                    ? "correct"
                    : isPicked
                      ? "wrong"
                      : "idle"
                  : isPicked
                    ? "picked"
                    : "idle";
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={revealed}
                    onClick={() => !revealed && setPicked(o.id)}
                    aria-label={`Option ${OPTION_KEYS[i]}${o.scene ? " (figure)" : `: ${localize(o.text!)}`}`}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      isFigural && "flex-col",
                      state === "idle" && "border-border hover:border-primary/50 hover:bg-accent",
                      state === "picked" && "border-primary bg-primary/10 ring-1 ring-primary/30",
                      state === "correct" && "border-emerald-500 bg-emerald-500/10",
                      state === "wrong" && "border-red-500 bg-red-500/10",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-bold",
                        state === "correct" && "border-emerald-500 bg-emerald-500 text-white",
                        state === "wrong" && "border-red-500 bg-red-500 text-white",
                        state === "picked" && "border-primary bg-primary text-primary-foreground",
                      )}
                    >
                      {revealed && isCorrect ? <Check className="h-4 w-4" /> : revealed && isPicked ? <X className="h-4 w-4" /> : OPTION_KEYS[i]}
                    </span>
                    {o.scene ? <SceneFigure scene={o.scene} className="h-24 w-24" /> : <span className="text-sm font-medium">{localize(o.text!)}</span>}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                <Keyboard className="h-3.5 w-3.5" /> A–{OPTION_KEYS[q.options.length - 1]} · Enter to {revealed ? "continue" : "submit"}
              </span>
              {!revealed ? (
                <Button onClick={submit} disabled={picked == null} className="ml-auto">
                  Submit
                </Button>
              ) : (
                <Button onClick={loadNext} className="ml-auto gap-1">
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <AnimatePresence>
          {revealed && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                      <Lightbulb className="h-5 w-5 text-amber-500" /> Explanation
                    </div>
                    {lastXp != null && (
                      <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400">+{lastXp} XP</Badge>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed">{localize(q.explanation)}</p>

                  {q.solutionTrace.length > 0 && (
                    <ol className="space-y-1.5 border-l-2 border-primary/30 pl-4 text-sm text-muted-foreground">
                      {q.solutionTrace.map((s, i) => (
                        <li key={i} className="relative">
                          <span className="absolute -left-[1.35rem] flex h-4 w-4 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary">
                            {i + 1}
                          </span>
                          {localize(s.text)}
                        </li>
                      ))}
                    </ol>
                  )}

                  {q.shortcut && (
                    <p className="rounded-lg bg-amber-500/10 p-3 text-sm">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">⚡ Shortcut: </span>
                      {localize(q.shortcut)}
                    </p>
                  )}
                  {q.alternativeMethod && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold">Alternative: </span>
                      {localize(q.alternativeMethod)}
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Side panel: streak + mastery */}
      <aside className="space-y-4">
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2 text-center">
              <Stat icon={<Flame className="h-4 w-4 text-orange-500" />} label="Day streak" value={meta.dayStreak} />
              <Stat icon={<TrendingUp className="h-4 w-4 text-primary" />} label="Today" value={meta.today} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Gauge className="h-3.5 w-3.5" /> Topic mastery
            </p>
            {topMastery.length === 0 ? (
              <p className="text-xs text-muted-foreground">Answer a few questions to build your mastery profile.</p>
            ) : (
              <div className="space-y-2.5">
                {topMastery.map(([topic, m]) => (
                  <div key={topic}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate pr-2">{topic}</span>
                      <span className="text-muted-foreground">{m.mastery}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", masteryBar(m.mastery))} style={{ width: `${m.mastery}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-lg bg-muted/40 p-2">
      <div className="flex items-center justify-center gap-1 text-lg font-bold">
        {icon} {value}
      </div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}

function TopicPicker({
  groups,
  selected,
  setSelected,
  adaptive,
  setAdaptive,
  mode,
  setMode,
  band,
  setBand,
  onStart,
  loading,
}: {
  groups: TopicGroup[];
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  adaptive: boolean;
  setAdaptive: (b: boolean) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  band: Band;
  setBand: (b: Band) => void;
  onStart: () => void;
  loading: boolean;
}) {
  const toggle = (topic: string) => {
    const next = new Set(selected);
    if (selected.size === 0) {
      // If currently "all topics by default", clicking one activates ONLY that one
      setSelected(new Set([topic]));
      return;
    }
    if (next.has(topic)) {
      next.delete(topic);
    } else {
      next.add(topic);
    }
    setSelected(next);
  };

  const nonVerbal = groups.filter((g) => g.kind === "non-verbal");
  const verbal = groups.filter((g) => g.kind === "verbal");

  const selectAll = () => setSelected(new Set(groups.map((g) => g.topic)));
  const clearAll = () => setSelected(new Set());
  const selectVerbal = () => setSelected(new Set(verbal.map((g) => g.topic)));
  const selectNonVerbal = () => setSelected(new Set(nonVerbal.map((g) => g.topic)));

  const activeCount = selected.size === 0 ? groups.length : selected.size;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="border-primary/20 bg-gradient-to-br from-primary/10 to-violet-500/5">
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-500 text-white shadow-glow">
            <Brain className="h-7 w-7" />
          </span>
          <h2 className="text-xl font-bold">Reasoning Practice & Tests</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Comprehensive SSC, RRB & Banking exam coverage. Every question generated dynamically across all topics — zero duplicates.
          </p>

          {/* Mode switch: endless adaptive practice vs a fixed 25-question test */}
          <div className="flex rounded-full border bg-muted/40 p-1 text-sm">
            <button
              type="button"
              onClick={() => setMode("practice")}
              className={cn("rounded-full px-4 py-1.5 transition-all", mode === "practice" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground")}
            >
              Practice
            </button>
            <button
              type="button"
              onClick={() => setMode("test")}
              className={cn("rounded-full px-4 py-1.5 transition-all", mode === "test" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground")}
            >
              25-Question Test
            </button>
          </div>

          {mode === "practice" ? (
            <button
              type="button"
              onClick={() => setAdaptive(!adaptive)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition-all",
                adaptive ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground",
              )}
            >
              <Gauge className="h-4 w-4" />
              Adaptive difficulty: {adaptive ? "ON" : "OFF"}
            </button>
          ) : (
            <div className="w-full max-w-md space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Choose difficulty</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {BANDS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBand(b.id)}
                    className={cn(
                      "flex flex-col items-center rounded-xl border-2 px-2 py-2 text-sm transition-all",
                      band === b.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40",
                    )}
                  >
                    <span className="font-semibold">{b.label}</span>
                    <span className="text-[10px] leading-tight opacity-80">{b.hint}</span>
                  </button>
                ))}
              </div>
              <p className="flex items-center justify-center gap-1 text-[11px] text-red-600 dark:text-red-400">
                <Gauge className="h-3 w-3" /> SSC-style negative marking: correct +2, wrong −0.5, skipped 0
              </p>
            </div>
          )}

          <Button size="lg" onClick={onStart} disabled={loading} className="mt-1 gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Loading…" : mode === "test" ? `Generate 25-Question Test (${activeCount} Topics)` : `Start Practice (${activeCount} Topics)`}
          </Button>
          <p className="text-xs text-muted-foreground">
            {selected.size === 0 ? `All ${groups.length} topics included (Balanced Round-Robin)` : `${selected.size} of ${groups.length} topics selected`}
            {mode === "test" && ` · ${band} difficulty`}
          </p>
        </CardContent>
      </Card>

      {/* Quick Topic Selection Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Quick Filter ({activeCount}/{groups.length} Active)
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={selectAll}
            className="rounded-lg border bg-muted/50 px-2.5 py-1 text-xs font-medium hover:bg-accent"
          >
            All Topics ({groups.length})
          </button>
          <button
            type="button"
            onClick={selectNonVerbal}
            className="rounded-lg border bg-muted/50 px-2.5 py-1 text-xs font-medium hover:bg-accent"
          >
            Non-Verbal Only ({nonVerbal.length})
          </button>
          <button
            type="button"
            onClick={selectVerbal}
            className="rounded-lg border bg-muted/50 px-2.5 py-1 text-xs font-medium hover:bg-accent"
          >
            Verbal Only ({verbal.length})
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="rounded-lg border bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/20"
          >
            Reset Filter
          </button>
        </div>
      </div>

      <TopicSection title="Non-Verbal Reasoning" groups={nonVerbal} selected={selected} toggle={toggle} />
      <TopicSection title="Verbal Reasoning" groups={verbal} selected={selected} toggle={toggle} />
    </div>
  );
}

function TopicSection({
  title,
  groups,
  selected,
  toggle,
}: {
  title: string;
  groups: TopicGroup[];
  selected: Set<string>;
  toggle: (t: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">
        {groups.map((g) => {
          const on = selected.size === 0 || selected.has(g.topic);
          return (
            <button
              key={g.topic}
              type="button"
              onClick={() => toggle(g.topic)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-all",
                on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40",
              )}
            >
              {g.topic}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function levelColor(level: string): string {
  switch (level) {
    case "BEGINNER":
    case "EASY":
      return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
    case "MEDIUM":
      return "bg-amber-500/15 text-amber-600 dark:text-amber-400";
    case "HARD":
    case "EXPERT":
    case "OLYMPIAD":
      return "bg-red-500/15 text-red-600 dark:text-red-400";
    default:
      return "bg-primary/15 text-primary";
  }
}

function masteryBar(m: number): string {
  if (m >= 75) return "bg-emerald-500";
  if (m >= 50) return "bg-amber-500";
  return "bg-red-500";
}
