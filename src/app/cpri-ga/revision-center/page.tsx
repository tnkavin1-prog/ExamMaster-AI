import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, AlertCircle, CalendarDays, CalendarRange, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CpriRevisionCenterPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 86400000);
  const next7 = new Date(now.getTime() + 7 * 86400000);

  const [dueToday, overdue, tomorrowCount, next7Count, mastered] = await Promise.all([
    prisma.revisionCard.count({
      where: { userId: user.id, nextReviewAt: { lte: tomorrow } },
    }),
    prisma.revisionCard.count({ where: { userId: user.id, nextReviewAt: { lt: now } } }),
    prisma.revisionCard.count({
      where: { userId: user.id, nextReviewAt: { gt: tomorrow, lte: new Date(tomorrow.getTime() + 86400000) } },
    }),
    prisma.revisionCard.count({ where: { userId: user.id, nextReviewAt: { lte: next7 } } }),
    prisma.revisionCard.count({
      where: { userId: user.id, knowledgePoint: { userMastery: { some: { userId: user.id, masteryScore: { gte: 85 } } } } },
    }),
  ]);

  const weakCards = await prisma.revisionCard.count({
    where: {
      userId: user.id,
      knowledgePoint: { userMastery: { some: { userId: user.id, masteryScore: { lt: 50 } } } },
    },
  });

  const sections = [
    {
      label: "Due today",
      value: dueToday,
      icon: CalendarClock,
      href: "/cpri-ga/revision?mode=due",
      color: "text-primary",
      note: "Including overdue",
    },
    {
      label: "Overdue",
      value: overdue,
      icon: AlertCircle,
      href: "/cpri-ga/revision?mode=due",
      color: "text-red-500",
      note: "Clear these first",
    },
    {
      label: "Tomorrow",
      value: tomorrowCount,
      icon: CalendarDays,
      href: "/cpri-ga/revision?mode=due",
      color: "text-amber-500",
    },
    {
      label: "Next 7 days",
      value: next7Count,
      icon: CalendarRange,
      href: "/cpri-ga/revision?mode=due",
      color: "text-lime-500",
    },
    {
      label: "Weak cards",
      value: weakCards,
      icon: AlertCircle,
      href: "/cpri-ga/revision?mode=weak",
      color: "text-orange-500",
    },
    {
      label: "Mastered",
      value: mastered,
      icon: CheckCircle2,
      href: "/cpri-ga/knowledge-map",
      color: "text-green-500",
    },
  ];

  return (
    <div>
      <CpriHeader
        title="Revision Center"
        description="Spaced-repetition queue. Rates of Easy / Good / Hard / Forgot update the schedule."
        crumb="Revision Center"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className={cn("text-3xl font-bold tabular-nums", s.color)}>{s.value}</p>
                  <p className="text-sm font-medium">{s.label}</p>
                  {s.note && <p className="text-[11px] text-muted-foreground">{s.note}</p>}
                </div>
                <s.icon className={cn("h-6 w-6", s.color)} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/cpri-ga/revision?mode=due">
          <Button>
            <CalendarClock className="mr-1.5 h-4 w-4" /> Start Due
          </Button>
        </Link>
        <Link href="/cpri-ga/revision?mode=weak">
          <Button variant="outline">Start Weak</Button>
        </Link>
        <Link href="/cpri-ga/revision?mode=forgotten">
          <Button variant="outline">Start Forgotten</Button>
        </Link>
        <Link href="/cpri-ga/revision?mode=due">
          <Button variant="ghost">Start All</Button>
        </Link>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        New facts: 1 day → 3 → 7 → 15 → 30 → 60 → 90 days. Wrong answers shorten the interval;
        repeated success extends it. Difficulty and response time also adjust the schedule.
      </p>
    </div>
  );
}