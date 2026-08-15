// ============================================================================
// CPRI GA Engine - Knowledge Map (client)
// Visual progress map: modules with mastery, clickable nodes.
// ============================================================================

"use client";

import Link from "next/link";
import { ChevronRight, FolderTree } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface MapTopic {
  id: string;
  name: string;
  masteryAvg: number;
  kpCount: number;
}

interface MapModule {
  id: string;
  code: string;
  name: string;
  masteryAvg: number;
  color: string | null;
  topics: MapTopic[];
}

function nodeCls(mastery: number) {
  return cn(
    "rounded-lg border px-3 py-2 transition-colors",
    mastery >= 85
      ? "border-green-500/30 bg-green-500/10 hover:bg-green-500/20"
      : mastery >= 60
        ? "border-lime-500/30 bg-lime-500/10 hover:bg-lime-500/20"
        : mastery >= 40
          ? "border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20"
          : mastery > 0
            ? "border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20"
            : "border-white/10 bg-white/5 hover:bg-white/10"
  );
}

export function KnowledgeMapClient({ modules }: { modules: MapModule[] }) {
  const totalTopics = modules.reduce((s, m) => s + m.topics.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <FolderTree className="h-4 w-4" />
        {modules.length} modules · {totalTopics} topics — click a node to enter it
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {modules.map((m) => (
          <Card key={m.id}>
            <CardContent className="p-5">
              <Link href={`/cpri-ga/learn?moduleId=${m.id}`} className="group flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color ?? "#a78bfa" }} />
                  <h3 className="text-sm font-semibold group-hover:text-primary">{m.name}</h3>
                  <span className="text-[11px] text-muted-foreground">{m.code}</span>
                </div>
                <span className={cn("text-sm font-bold tabular-nums", m.masteryAvg >= 75 ? "text-green-500" : m.masteryAvg >= 50 ? "text-amber-500" : "text-muted-foreground")}>
                  {Math.round(m.masteryAvg)}%
                </span>
              </Link>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.round(m.masteryAvg)}%`,
                    background: m.color ?? "#a78bfa",
                  }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {m.topics.map((t) => (
                  <Link
                    key={t.id}
                    href={`/cpri-ga/learn?topicId=${t.id}`}
                    className={cn("group/t flex flex-col gap-0.5", nodeCls(t.masteryAvg))}
                  >
                    <span className="flex items-center gap-1 text-xs font-medium">
                      <ChevronRight className="h-3 w-3 transition-transform group-hover/t:translate-x-0.5" />
                      <span className="truncate">{t.name}</span>
                    </span>
                    <span className="pl-4 text-[10px] tabular-nums text-muted-foreground">
                      {Math.round(t.masteryAvg)}% · {t.kpCount} facts
                    </span>
                  </Link>
                ))}
                {m.topics.length === 0 && (
                  <p className="col-span-full py-1 text-[11px] text-muted-foreground">
                    Topics being prepared.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}