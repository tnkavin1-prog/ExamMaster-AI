// ============================================================================
// CPRI GA Engine - Analytics (client)
// Attempt trends, accuracy by difficulty, subject/topic accuracy, mock scores.
// ============================================================================

"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DIFFICULTY_META } from "@/lib/cpri/constants";

interface AnalyticsData {
  totalAttempts: number;
  totalCorrect: number;
  accuracy: number;
  avgResponseTime: number;
  kpsLearned: number;
  kpsMastered: number;
  revisionCount: number;
  masteryAvg: number;
  streak: number;
  last30: Array<{ date: string; attempted: number; correct: number }>;
  difficultyAccuracy: Array<{ difficulty: string; accuracy: number; count: number }>;
  topicAccuracy: Array<{ name: string; accuracy: number; attempts: number }>;
  mockScores: Array<{ date: string; score: number; max: number }>;
}

export function AnalyticsClient({ data }: { data: AnalyticsData }) {
  const last30Chart = useMemo(
    () =>
      data.last30.map((d) => ({
        ...d,
        date: new Date(d.date).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
      })),
    [data.last30]
  );

  const difficultyChart = useMemo(
    () =>
      data.difficultyAccuracy.map((d) => ({
        name: DIFFICULTY_META[d.difficulty as keyof typeof DIFFICULTY_META]?.label ?? d.difficulty,
        accuracy: Math.round(d.accuracy),
        count: d.count,
      })),
    [data.difficultyAccuracy]
  );

  const topicChart = useMemo(
    () => [...data.topicAccuracy].sort((a, b) => a.accuracy - b.accuracy).slice(0, 10),
    [data.topicAccuracy]
  );

  const mockChart = data.mockScores.map((m) => ({
    ...m,
    date: new Date(m.date).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    pct: m.max > 0 ? Math.round((m.score / m.max) * 100) : 0,
  }));

  const statCards = [
    { label: "Questions attempted", value: data.totalAttempts },
    { label: "Correct", value: data.totalCorrect },
    { label: "Accuracy", value: `${data.accuracy}%` },
    { label: "Avg response", value: `${Math.round(data.avgResponseTime)}s` },
    { label: "Facts learned", value: data.kpsLearned },
    { label: "Facts mastered", value: data.kpsMastered },
    { label: "Revisions done", value: data.revisionCount },
    { label: "Avg mastery", value: `${Math.round(data.masteryAvg)}%` },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xl font-bold tabular-nums">{s.value}</p>
              <p className="text-[11px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* 30-day attempt trend */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-sm font-semibold">Last 30 days</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={last30Chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#888" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#888" }} />
                  <Tooltip
                    contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 8 }}
                    labelStyle={{ color: "#ddd" }}
                  />
                  <Bar dataKey="attempted" fill="#a78bfa" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="correct" fill="#34d399" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Difficulty accuracy */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-sm font-semibold">Accuracy by difficulty</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={difficultyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#888" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#888" }} />
                  <Tooltip
                    contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 8 }}
                    labelStyle={{ color: "#ddd" }}
                  />
                  <Bar dataKey="accuracy" radius={[3, 3, 0, 0]}>
                    {difficultyChart.map((d, i) => (
                      <Cell key={i} fill={d.accuracy >= 70 ? "#34d399" : d.accuracy >= 50 ? "#fbbf24" : "#f87171"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Topic accuracy */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-sm font-semibold">Topic accuracy (weakest first)</h3>
            {topicChart.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No data yet.</p>
            ) : (
              <div className="space-y-2">
                {topicChart.map((t) => (
                  <div key={t.name} className="flex items-center gap-3">
                    <span className="w-32 truncate text-xs text-muted-foreground">{t.name}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={cn("h-full rounded-full", t.accuracy < 40 ? "bg-red-500" : t.accuracy < 60 ? "bg-amber-500" : "bg-green-500")}
                        style={{ width: `${Math.max(3, t.accuracy)}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">
                      {Math.round(t.accuracy)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Mock scores */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-sm font-semibold">Mock scores</h3>
            {mockChart.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Take a mock to see scores here.
              </p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mockChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#888" }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#888" }} />
                    <Tooltip
                      contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 8 }}
                      labelStyle={{ color: "#ddd" }}
                      formatter={(v: number) => [`${v}%`, "Score"]}
                    />
                    <Bar dataKey="pct" radius={[3, 3, 0, 0]}>
                      {mockChart.map((m, i) => (
                        <Cell key={i} fill={m.pct >= 75 ? "#34d399" : m.pct >= 50 ? "#fbbf24" : "#f87171"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {data.mockScores.slice(-3).map((m, i) => (
                <Badge key={i} variant="outline">
                  {new Date(m.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}:{" "}
                  {m.max > 0 ? Math.round((m.score / m.max) * 100) : 0}%
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}