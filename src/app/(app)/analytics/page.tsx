import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { Target, ListChecks, BookMarked, Clock, Flame, TrendingUp, TrendingDown } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { computeAnalytics } from "@/lib/analytics/compute";
import { formatDuration } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const AnalyticsCharts = dynamic(
  () => import("@/components/analytics/analytics-charts").then((m) => m.AnalyticsCharts),
  {
    loading: () => (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card><CardHeader><Skeleton className="h-5 w-40" /></CardHeader><CardContent><Skeleton className="h-64 w-full rounded-xl" /></CardContent></Card>
        <Card><CardHeader><Skeleton className="h-5 w-40" /></CardHeader><CardContent><Skeleton className="h-64 w-full rounded-xl" /></CardContent></Card>
      </div>
    ),
  }
);

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const data = await computeAnalytics(user.id);
  const o = data.overall;

  const stats = [
    { label: "Overall accuracy", value: `${o.overallAccuracy}%`, icon: Target, tint: "text-indigo-500" },
    { label: "Quizzes taken", value: o.totalQuizzes, icon: ListChecks, tint: "text-sky-500" },
    { label: "Words learned", value: o.totalWords, icon: BookMarked, tint: "text-emerald-500" },
    { label: "Study time", value: formatDuration(o.studyMinutes * 60), icon: Clock, tint: "text-amber-500" },
    { label: "Current streak", value: `${o.currentStreak}d`, icon: Flame, tint: "text-orange-500" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">Track your progress and find what to focus on next.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <s.icon className={`h-7 w-7 ${s.tint}`} />
              <div>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AnalyticsCharts data={data} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingDown className="h-5 w-5 text-red-500" /> Weak areas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.weakAreas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Take some quizzes to identify weak areas.</p>
            ) : (
              data.weakAreas.map((w) => (
                <div key={w.subject} className="flex items-center justify-between text-sm">
                  <span>{w.subject}</span>
                  <Badge variant="destructive">{w.accuracy}%</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-emerald-500" /> Strong areas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.strongAreas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Take some quizzes to identify strong areas.</p>
            ) : (
              data.strongAreas.map((w) => (
                <div key={w.subject} className="flex items-center justify-between text-sm">
                  <span>{w.subject}</span>
                  <Badge variant="success">{w.accuracy}%</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
