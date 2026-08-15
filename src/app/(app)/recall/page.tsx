import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { RecallNav } from "@/components/recall/recall-nav";
import { getDashboardData } from "@/server/actions/reasoning-recall";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Database,
  EyeOff,
  AlarmClock,
  Flame,
  Trophy,
  ArrowRight,
  Layers,
  PlayCircle,
  Upload,
  RefreshCcw,
  ShieldAlert,
  Star,
  CircleDashed,
  CalendarDays,
  BookMarked,
} from "lucide-react";

export const metadata = {
  title: "Recall · Examverse",
};

export default async function RecallDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const res = await getDashboardData();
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
  const d = res.data;
  const bank = d.bank;

  const stats = [
    { label: "Question Bank", value: bank.total, icon: Database, hint: "Across all imported sets" },
    { label: "Unseen", value: bank.unseen, icon: EyeOff, hint: "Never served yet", color: "text-sky-400" },
    { label: "Due", value: bank.due, icon: AlarmClock, hint: "Ready for recall", color: "text-amber-400" },
    { label: "Overdue", value: bank.overdue, icon: RefreshCcw, hint: "Past due window", color: "text-orange-400" },
    { label: "Weak", value: bank.weak, icon: Flame, hint: "< 60% accuracy", color: "text-red-400" },
    { label: "Mastered", value: bank.mastered, icon: Trophy, hint: "On long interval", color: "text-emerald-400" },
    { label: "Important", value: bank.important, icon: Star, hint: "Importance ≥ 70", color: "text-violet-400" },
    { label: "Needs review", value: bank.needsReview + bank.needsVerification, icon: ShieldAlert, hint: "Verification gate backlog", color: "text-amber-400" },
  ];

  const coveredPct = bank.total > 0 ? Math.round((d.coverage.recalledAtLeastOnce / bank.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Recall</h1>
          <p className="text-muted-foreground">
            Your personal question bank with spaced repetition. Import once, revise forever.
          </p>
        </div>
        <RecallNav />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="space-y-2 pt-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <s.icon className={`h-4 w-4 ${s.color ?? "text-primary"}`} />
              </div>
              <p className="text-3xl font-bold tracking-tight">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Cycle + coverage */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" /> Recall coverage
            </CardTitle>
            <CardDescription>
              {d.coverage.recalledAtLeastOnce} of {bank.total} questions touched at least once.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={coveredPct} className="h-2.5" />
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <span className="text-muted-foreground">
                Due tomorrow: <span className="font-semibold text-foreground">{d.dueTomorrow}</span>
              </span>
              <span className="text-muted-foreground">
                Due this week: <span className="font-semibold text-foreground">{d.dueThisWeek}</span>
              </span>
              <span className="text-muted-foreground">
                Concepts:{" "}
                <span className="font-semibold text-foreground">
                  {d.concepts.reviewed}/{d.concepts.available}
                </span>
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Last session</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {d.recentSession ? (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold">{d.recentSession.correct}</span>
                  <span className="text-muted-foreground">
                    / {d.recentSession.total} correct
                    {d.recentSession.skipped > 0 && ` · ${d.recentSession.skipped} skipped`}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {d.recentSession.mode?.replaceAll("_", " ").toLowerCase()} ·{" "}
                  {d.recentSession.completedAt
                    ? new Date(d.recentSession.completedAt).toLocaleDateString()
                    : "in progress"}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No completed session yet.</p>
            )}
            <div className="flex gap-2 pt-2">
              <Button asChild size="sm">
                <Link href="/recall/learn">
                  <PlayCircle className="h-4 w-4" /> Start recall
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/recall/sources">
                  <Upload className="h-4 w-4" /> Import
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cycle progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CircleDashed className="h-4 w-4 text-primary" /> Current cycle
          </CardTitle>
          <CardDescription>
            Cycle = coverage of the eligible pool. SRS timing lives separately in your schedule.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {d.cycle ? (
            <>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                <span className="text-muted-foreground">
                  Cycle <span className="font-semibold text-foreground">{d.cycle.cycleNumber}</span>
                </span>
                <span className="text-muted-foreground">
                  Scope <span className="font-semibold text-foreground">{d.cycle.subject}</span>
                </span>
                <span className="text-muted-foreground">
                  {d.cycle.seenCount} / {d.cycle.totalEligible} seen
                </span>
                <span className="text-muted-foreground">
                  <span className="font-semibold text-foreground">{d.cycle.remaining}</span> remaining
                </span>
                <span
                  className={
                    d.cycle.status === "COMPLETED"
                      ? "font-semibold text-emerald-400"
                      : "font-semibold text-amber-400"
                  }
                >
                  {d.cycle.status === "COMPLETED" ? "Completed" : "In progress"}
                </span>
              </div>
              <Progress value={d.cycle.pct} className="h-2.5" />
              <p className="text-xs text-muted-foreground">
                {d.cycle.pct}% of the eligible pool exposed this cycle.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              No cycle yet — start your first session to begin coverage tracking.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Day + subject coverage */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4 text-primary" /> Day coverage
            </CardTitle>
            <CardDescription>Cumulative verified pool per cohort day.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {d.dayCoverage.length === 0 && (
              <p className="text-sm text-muted-foreground">No imports yet.</p>
            )}
            {d.dayCoverage.map((p) => (
              <div key={p.cohortDay} className="flex items-center gap-3 text-sm">
                <span className="w-16 shrink-0 font-medium">Day {p.cohortDay}</span>
                <div className="flex-1">
                  <Progress
                    value={p.cumulativeVerified > 0 ? Math.min(100, (p.cumulativeRecalled / p.cumulativeVerified) * 100) : 0}
                    className="h-2"
                  />
                </div>
                <span className="w-44 shrink-0 text-right text-xs text-muted-foreground">
                  {p.recalled}/{p.verified} recalled · {p.imported} imported
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookMarked className="h-4 w-4 text-primary" /> Subject coverage
            </CardTitle>
            <CardDescription>Verified pool and recall progress per subject.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {d.subjectCoverage.length === 0 && (
              <p className="text-sm text-muted-foreground">No subjects tracked yet.</p>
            )}
            {d.subjectCoverage.map((s) => (
              <div key={s.subject} className="flex items-center gap-3 text-sm">
                <span className="w-40 shrink-0 truncate font-medium">{s.subject}</span>
                <div className="flex-1">
                  <Progress
                    value={s.verified > 0 ? Math.min(100, (s.recalled / s.verified) * 100) : 0}
                    className="h-2"
                  />
                </div>
                <span className="w-28 shrink-0 text-right text-xs text-muted-foreground">
                  {s.recalled}/{s.verified} · {s.total} total
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {bank.unseen > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
            <p className="text-sm">
              <span className="font-semibold text-primary">{bank.unseen} questions</span>{" "}
              <span className="text-muted-foreground">
                have never been shown. An "All Unseen" session clears new ground first.
              </span>
            </p>
            <Button asChild size="sm">
              <Link href="/recall/learn">
                Review unseen <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}