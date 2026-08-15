// ============================================================================
// CPRI GA Engine - Current Affairs (client)
// Tabs: Today / Week / Month / 3M / 6M / 12M + category filter.
// ============================================================================

"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Circle, Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { markCurrentAffairRead, toggleCpriBookmark } from "@/server/actions/cpri-ga";
import { caCategoryLabel } from "@/lib/cpri/ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface CAItem {
  id: string;
  title: string;
  eventDate: string;
  category: string;
  summary: string;
  whyImportant: string | null;
  examFacts: string[] | null;
  possibleMCQ: string | null;
  cpriPriority: number;
  isRead: boolean;
  bookmarked: boolean;
}

type WindowKey = "today" | "week" | "month" | "q3" | "q6" | "y12";

const WINDOWS: Array<{ key: WindowKey; label: string; days: number | null }> = [
  { key: "today", label: "Today", days: 1 },
  { key: "week", label: "This Week", days: 7 },
  { key: "month", label: "This Month", days: 30 },
  { key: "q3", label: "3 Months", days: 90 },
  { key: "q6", label: "6 Months", days: 180 },
  { key: "y12", label: "12 Months", days: 365 },
];

export function CurrentAffairsClient({ initialItems }: { initialItems: CAItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [window, setWindow] = useState<WindowKey>("month");
  const [category, setCategory] = useState<string>("ALL");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const i of items) set.add(i.category);
    return ["ALL", ...set];
  }, [items]);

  const filtered = useMemo(() => {
    const days = WINDOWS.find((w) => w.key === window)?.days;
    const cutoff = days ? new Date(Date.now() - days * 86400000) : null;
    return items
      .filter((i) => (cutoff ? new Date(i.eventDate) >= cutoff : true))
      .filter((i) => category === "ALL" || i.category === category)
      .sort((a, b) => +new Date(b.eventDate) - +new Date(a.eventDate));
  }, [items, window, category]);

  const markRead = async (item: CAItem) => {
    if (item.isRead) return;
    const res = await markCurrentAffairRead({ currentAffairId: item.id });
    if (res.ok) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)));
    }
  };

  const toggleBookmark = async (item: CAItem) => {
    const res = await toggleCpriBookmark({ targetType: "CURRENT_AFFAIR", targetId: item.id });
    if (res.ok) {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, bookmarked: !i.bookmarked } : i))
      );
    }
  };

  const unread = filtered.filter((i) => !i.isRead).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          {WINDOWS.map((w) => (
            <button
              key={w.key}
              onClick={() => setWindow(w.key)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                window === w.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {w.label}
            </button>
          ))}
        </div>
        <span className="ml-auto text-xs text-muted-foreground">
          {filtered.length} items · {unread} unread
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              category === c
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-white/10 text-muted-foreground hover:text-foreground"
            )}
          >
            {c === "ALL" ? "All" : caCategoryLabel(c)}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            onClick={() => markRead(item)}
            className={cn(
              "cursor-pointer rounded-2xl border p-5 transition-colors",
              item.isRead ? "border-white/5 bg-white/[0.02]" : "border-white/10 bg-white/5 hover:border-primary/30"
            )}
          >
            <div className="flex items-start gap-3">
              {item.isRead ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <Badge variant="outline">{caCategoryLabel(item.category)}</Badge>
                  {item.cpriPriority >= 8 && (
                    <Badge variant="destructive" className="bg-red-500/10 text-red-500">
                      High priority
                    </Badge>
                  )}
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {new Date(item.eventDate).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.summary}</p>

                {!item.isRead && (
                  <div className="rounded-xl bg-white/5 p-3 text-sm">
                    {item.whyImportant && (
                      <p className="text-xs text-primary">
                        <span className="font-semibold">Why it matters: </span>
                        {item.whyImportant}
                      </p>
                    )}
                    {item.examFacts && item.examFacts.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {item.examFacts.map((f, i) => (
                          <li key={i} className="flex gap-2 text-xs">
                            <span className="text-primary">*</span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.possibleMCQ && (
                      <p className="mt-2 text-xs italic text-muted-foreground">{item.possibleMCQ}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBookmark(item);
                    }}
                  >
                    <Bookmark
                      className={cn("h-3.5 w-3.5", item.bookmarked && "fill-amber-500 text-amber-500")}
                    />
                    {item.bookmarked ? "Bookmarked" : "Bookmark"}
                  </Button>
                  {item.isRead && (
                    <span className="text-xs text-muted-foreground">Read</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No current-affairs items in this window yet.
          </p>
        )}
      </div>
    </div>
  );
}