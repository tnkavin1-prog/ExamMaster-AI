import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { RecallNav } from "@/components/recall/recall-nav";
import { getAnalyticsData } from "@/server/actions/reasoning-recall";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Database,
  Target,
  Gauge,
  Layers,
  Timer,
  ListChecks,
  AlertTriangle,
} from "lucide-react";

export const metadata = {
  title: "Analytics · Recall · Examverse",
};

export default async function RecallAnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const res = await getAnalyticsData();
  if (!res.ok || !res.data) {
    return (
      <div className="space-y-6">
        <RecallNav />
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">{res.error}</CardContent>
        </Card>
      </div>
    );
  }
  const a = res.data;

  const cards = [
    { label: "Total questions", value: a.totalQuestions, icon: Database },
    { label: "Sources", value: a.totalSources, icon: Layers },
    { label: "Sessions completed", value: a.sessionsCompleted, icon: ListChecks },
    { label: "Accuracy", value: `${a.accuracy}%`, icon: Target },
    { label: "Avg response", value: `${(a.avgResponseTimeMs / 1000).toFixed(1)}s`, icon: Timer },
    { label: "Learned today", value: a.learnedToday, icon: Gauge },
  ];

  const stateBars = [
    { label: "Seen", value: a.questionsSeen, pct: a.totalQuestions ? (a.questionsSeen / a.totalQuestions) * 100 : 0, color: "bg-sky-400" },
    { label: "Unseen", value: a.questionsUnseen, pct: a.totalQuestions ? (a.questionsUnseen / a.totalQuestions) * 100 : 0, color: "bg-slate-400" },
    { label: "Due now", value: a.questionsDue, pct: a.totalQuestions ? (a.questionsDue / a.totalQuestions) * 100 : 0, color: "bg-amber-400" },
    { label: "Weak", value: a.weakQuestions, pct: a.totalQuestions ? (a.weakQuestions / a.totalQuestions) * 100 : 0, color: "bg-red-400" },
    { label: "Mastered", value: a.questionsMastered, pct: a.totalQuestions ? (a.questionsMastered / a.totalQuestions) * 100 : 0, color: "bg-emerald-400" },
  ];

  const recent = a.recentSessions ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground">How your bank and recall history are evolving.</p>
        </div>
        <RecallNav />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="space-y-2 pt-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{c.label}</p>
                <c.icon className="h-4 w-4 text-primary" />
              </div>
              <p className="text-2xl font-bold tracking-tight">{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-primary" /> Bank state
            </CardTitle>
            <CardDescription>Coverage: {a.coveragePct}% of your bank touched.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stateBars.map((b) => (
              <div key={b.label} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{b.label}</span>
                  <span className="font-medium">{b.value}</span>
                </div>
                <Progress value={Math.min(100, b.pct)} indicatorClass={b.color} className="h-2" />
              </div>
            ))}
            <p className="pt-2 text-xs text-muted-foreground">
              Due tomorrow: {a.dueTomorrow} · Due this week: {a.dueThisWeek}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4 text-primary" /> Concepts &amp; sessions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Concepts reviewed</span>
                <span className="font-medium">
                  {a.conceptCoverage.reviewed}/{a.conceptCoverage.available}
                </span>
              </div>
              <Progress
                value={
                  a.conceptCoverage.available
                    ? (a.conceptCoverage.reviewed / a.conceptCoverage.available) * 100
                    : 0
                }
                className="h-2"
              />
            </div>
            {a.conceptCoverage.needingAttention > 0 && (
              <p className="flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
                <AlertTriangle className="h-4 w-4" /> {a.conceptCoverage.needingAttention} concept
                {a.conceptCoverage.needingAttention > 1 ? "s" : ""} untouched yet.
              </p>
            )}
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Recent sessions</p>
              {recent.length === 0 && <p className="text-sm text-muted-foreground">None completed yet.</p>}
              {recent.slice(0, 8).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm"
                >
                  <span className="text-muted-foreground">{s.mode.replaceAll("_", " ").toLowerCase()}</span>
                  <span>
                    <span className="font-semibold text-emerald-400">{s.correctCount}</span>
                    <span className="text-muted-foreground">
                      {" "}· {s.quizSize} · {s.skippedCount} skipped
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}