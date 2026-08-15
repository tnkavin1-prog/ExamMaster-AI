// ============================================================================
// CPRI GA Engine - Weakness Center (client)
// Topic-wise accuracy + mastery tiers, recommended next steps.
// ============================================================================

"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldAlert, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { weaknessTier, type WeaknessTier } from "@/lib/cpri/readiness";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface WeakTopic {
  topicId: string;
  topicName: string;
  moduleName: string;
  attempts: number;
  correct: number;
  accuracy: number;
  masteryScore: number;
  lastAttemptAt: string | null;
}

const TIER_STYLE: Record<WeaknessTier, { label: string; badge: string; bar: string }> = {
  CRITICAL: { label: "CRITICAL", badge: "bg-red-500/15 text-red-500 border-red-500/30", bar: "bg-red-500" },
  WEAK: { label: "WEAK", badge: "bg-orange-500/15 text-orange-500 border-orange-500/30", bar: "bg-orange-500" },
  AVERAGE: { label: "AVERAGE", badge: "bg-amber-500/15 text-amber-500 border-amber-500/30", bar: "bg-amber-500" },
  STRONG: { label: "STRONG", badge: "bg-lime-500/15 text-lime-500 border-lime-500/30", bar: "bg-lime-500" },
  MASTERED: { label: "MASTERED", badge: "bg-green-500/15 text-green-500 border-green-500/30", bar: "bg-green-500" },
};

export function WeaknessClient({ topics }: { topics: WeakTopic[] }) {
  const tiered = topics.map((t) => ({ ...t, tier: weaknessTier(t.accuracy, t.masteryScore) }));

  const critical = tiered.filter((t) => t.tier === "CRITICAL" || t.tier === "WEAK");
  const mastered = tiered.filter((t) => t.tier === "MASTERED").length;
  const strong = tiered.filter((t) => t.tier === "STRONG").length;

  const recommendation =
    critical.length > 0
      ? {
          text: `Start with your ${critical.length} critical/weak topics. Master them in order of lowest accuracy first.`,
          action: { label: "Study weakest topic", href: `/cpri-ga/learn?topicId=${critical[0].topicId}` },
        }
      : mastered === topics.length && topics.length > 0
        ? { text: "Everything looks mastered. Take a full mock to confirm retention.", action: { label: "Take mock", href: "/cpri-ga/mock" } }
        : {
            text: "No weak topics detected yet. Practice questions to build your weakness profile.",
            action: { label: "Practice now", href: "/cpri-ga/practice" },
          };

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <ShieldAlert className="h-6 w-6 text-red-500" />
            <div>
              <p className="text-2xl font-bold">{critical.length}</p>
              <p className="text-xs text-muted-foreground">Critical / Weak topics</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <TrendingUp className="h-6 w-6 text-lime-500" />
            <div>
              <p className="text-2xl font-bold">{strong}</p>
              <p className="text-xs text-muted-foreground">Strong topics</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <CheckCircle2 className="h-6 w-6 text-green-500" />
            <div>
              <p className="text-2xl font-bold">{mastered}</p>
              <p className="text-xs text-muted-foreground">Mastered topics</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommendation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-semibold">Recommended next</p>
            <p className="text-sm text-muted-foreground">{recommendation.text}</p>
          </div>
        </div>
        <Link href={recommendation.action.href}>
          <Button>{recommendation.action.label}</Button>
        </Link>
      </div>

      {/* Topic list */}
      <div className="space-y-2">
        {tiered.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Answer some questions to build your weakness profile.
          </p>
        )}
        {tiered
          .sort((a, b) => a.accuracy - b.accuracy)
          .map((t) => {
            const style = TIER_STYLE[t.tier];
            return (
              <div key={t.topicId} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">{t.topicName}</p>
                      <Badge variant="outline" className={cn("border", style.badge)}>
                        {style.label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {t.moduleName} · {t.attempts} attempts · {t.correct} correct
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-white/10 sm:block">
                      <div className={cn("h-full rounded-full", style.bar)} style={{ width: `${t.accuracy}%` }} />
                    </div>
                    <span className="w-10 text-right text-sm font-semibold tabular-nums">{t.accuracy}%</span>
                    <div className="flex gap-1.5">
                      <Link href={`/cpri-ga/learn?topicId=${t.topicId}`}>
                        <Button size="sm" variant="outline">Learn</Button>
                      </Link>
                      <Link href={`/cpri-ga/practice?topicId=${t.topicId}`}>
                        <Button size="sm">Practice</Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}