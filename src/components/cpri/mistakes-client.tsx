// ============================================================================
// CPRI GA Engine - Mistakes (client)
// Wrong-question pool with review / retry / resolve actions.
// ============================================================================

"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, Repeat, CheckCircle2, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveMistake } from "@/server/actions/cpri-ga";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface MistakeItem {
  questionId: string;
  questionText: string;
  topicName: string;
  moduleName: string;
  wrongCount: number;
  correctCount: number;
  lastWrongAt: string;
  masteryScore: number;
  knowledgePointId: string;
  knowledgePointTitle: string;
}

interface MistakeStats {
  total: number;
  unresolved: number;
  repeated: number;
  recentlyCorrected: number;
}

export function MistakesClient({ initialMistakes, stats }: { initialMistakes: MistakeItem[]; stats: MistakeStats }) {
  const [mistakes, setMistakes] = useState(initialMistakes);

  const resolve = async (m: MistakeItem) => {
    const res = await resolveMistake({ knowledgePointId: m.knowledgePointId });
    if (res.ok) {
      setMistakes((prev) =>
        prev.map((x) => (x.questionId === m.questionId ? { ...x, masteryScore: 70 } : x))
      );
      toast.success("Marked as resolved — stays in revision queue.");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Total mistakes" value={stats.total} icon={<AlertCircle className="h-5 w-5" />} cls="text-red-500" />
        <Stat label="Unresolved" value={stats.unresolved} icon={<Repeat className="h-5 w-5" />} cls="text-orange-500" />
        <Stat label="Repeated" value={stats.repeated} icon={<TrendingUp className="h-5 w-5" />} cls="text-amber-500" />
        <Stat label="Recently corrected" value={stats.recentlyCorrected} icon={<CheckCircle2 className="h-5 w-5" />} cls="text-green-500" />
      </div>

      <div className="space-y-2">
        {mistakes.map((m) => (
          <Card key={m.questionId}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-snug">{m.questionText}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{m.topicName}</Badge>
                    <span>{m.moduleName}</span>
                    <span className="tabular-nums">
                      {m.wrongCount}× wrong · {m.correctCount}× correct
                    </span>
                    <span className="tabular-nums">
                      · last wrong {new Date(m.lastWrongAt).toLocaleDateString()}
                    </span>
                    {m.masteryScore >= 70 && (
                      <Badge variant="secondary" className="border-green-500/30 text-green-500">
                        Resolving
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Fact: {m.knowledgePointTitle}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Link href={`/cpri-ga/practice?questionId=${m.questionId}`}>
                    <Button size="sm" variant="outline">
                      Retry
                    </Button>
                  </Link>
                  {m.masteryScore < 70 && (
                    <Button size="sm" variant="ghost" onClick={() => resolve(m)}>
                      Master
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {mistakes.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/5 py-12 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-green-500" />
            <p className="mt-2 text-sm text-muted-foreground">
              Mistake pool is empty. Keep practicing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, icon, cls }: { label: string; value: number; icon: React.ReactNode; cls: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5", cls)}>
          {icon}
        </span>
        <div>
          <p className="text-xl font-bold tabular-nums">{value}</p>
          <p className="text-[11px] text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}