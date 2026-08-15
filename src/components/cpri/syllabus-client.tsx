// ============================================================================
// CPRI GA Engine - Syllabus Tree (client)
// Modules -> Topics with progress, expand/collapse, search.
// ============================================================================

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, BookOpen, Play, Search, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface TopicInfo {
  id: string;
  code: string;
  name: string;
  kpCount: number;
  questionCount: number;
  masteredCount: number;
  lastRevised: string | null;
  masteryAvg: number;
}

interface ModuleInfo {
  id: string;
  code: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  kpCount: number;
  questionCount: number;
  masteredCount: number;
  masteryAvg: number;
  topics: TopicInfo[];
}

export function SyllabusClient({ modules }: { modules: ModuleInfo[] }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"order" | "mastery" | "weakness">("order");

  const filtered = useMemo(() => {
    let list = modules;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list
        .map((m) => ({
          ...m,
          topics: m.topics.filter((t) => t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q)),
        }))
        .filter((m) => m.name.toLowerCase().includes(q) || m.topics.length > 0);
    }
    if (sortBy === "mastery") {
      list = [...list].sort((a, b) => a.masteryAvg - b.masteryAvg);
    } else if (sortBy === "weakness") {
      list = [...list].sort((a, b) => a.masteryAvg - b.masteryAvg);
    }
    return list;
  }, [modules, query, sortBy]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const progressCls = (m: number) =>
    cn(
      "h-1.5 rounded-full",
      m >= 85 ? "bg-green-500" : m >= 60 ? "bg-lime-500" : m >= 40 ? "bg-amber-500" : "bg-red-500"
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modules and topics..."
            className="pl-9"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as never)}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
        >
          <option value="order">Sort: Order</option>
          <option value="mastery">Sort: Lowest mastery</option>
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((m) => {
          const isOpen = expanded.has(m.id);
          const mastery = Math.round(m.masteryAvg);
          return (
            <div key={m.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
              <button
                onClick={() => toggle(m.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5"
              >
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <BookOpen className="h-4 w-4 shrink-0" style={{ color: m.color ?? undefined }} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold">{m.name}</span>
                    <Badge variant="outline" className="hidden sm:inline-flex">
                      {m.code}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
                      <div className={progressCls(mastery)} style={{ width: `${mastery}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {mastery}% · {m.kpCount} facts · {m.questionCount} questions
                    </span>
                  </div>
                </div>
                <div className="hidden items-center gap-1.5 sm:flex">
                  <Link href={`/cpri-ga/learn?moduleId=${m.id}`} onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="outline">
                      <Play className="mr-1 h-3 w-3" /> Learn
                    </Button>
                  </Link>
                  <Link href={`/cpri-ga/practice?moduleId=${m.id}`} onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost">
                      <ListChecks className="mr-1 h-3 w-3" /> Practice
                    </Button>
                  </Link>
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-white/5 bg-white/[0.02] px-4 py-2">
                  {m.description && (
                    <p className="pb-2 pt-1 text-xs text-muted-foreground">{m.description}</p>
                  )}
                  {m.topics.length === 0 && (
                    <p className="py-2 text-xs text-muted-foreground">Topics are being prepared.</p>
                  )}
                  <div className="space-y-1">
                    {m.topics.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/5"
                      >
                        <span className="w-16 shrink-0 text-[11px] tabular-nums text-muted-foreground">
                          {t.code}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/cpri-ga/learn?topicId=${t.id}`}
                              className="truncate text-sm hover:text-primary"
                            >
                              {t.name}
                            </Link>
                            <span className="text-xs text-muted-foreground">
                              {t.kpCount} facts
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2">
                            <div className="h-1 w-20 overflow-hidden rounded-full bg-white/10">
                              <div
                                className={progressCls(t.masteryAvg)}
                                style={{ width: `${Math.round(t.masteryAvg)}%` }}
                              />
                            </div>
                            <span className="text-[10px] tabular-nums text-muted-foreground">
                              {Math.round(t.masteryAvg)}% · {t.questionCount} Q
                            </span>
                          </div>
                        </div>
                        <Link href={`/cpri-ga/practice?topicId=${t.id}`}>
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs">
                            Practice
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No modules match your search.
          </p>
        )}
      </div>
    </div>
  );
}