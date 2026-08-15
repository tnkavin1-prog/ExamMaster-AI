// ============================================================================
// CPRI GA Engine - Bookmarks (client)
// Bookmarks: questions, facts, current affairs with categories.
// ============================================================================

"use client";

import Link from "next/link";
import { useState } from "react";
import { BookmarkX, Newspaper, FileText, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleCpriBookmark } from "@/server/actions/cpri-ga";
import { caCategoryLabel } from "@/lib/cpri/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface BookmarkItem {
  id: string;
  type: string; // CPRI_QUESTION | CPRI_FACT | CPRI_CURRENT_AFFAIR
  category: string;
  createdAt: string;
  question: {
    id: string;
    text: string;
    topicName: string | null;
    moduleId: string;
    knowledgePointId: string;
  } | null;
  currentAffair: { id: string; title: string; category: string } | null;
}

const CATEGORIES = ["ALL", "IMPORTANT", "DIFFICULT", "REVISE_LATER", "EXAM_TRAPS"];

export function BookmarksClient({ initialItems }: { initialItems: BookmarkItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [filter, setFilter] = useState("ALL");

  const filtered = items.filter((i) => filter === "ALL" || i.category === filter);

  const remove = async (item: BookmarkItem) => {
    if (item.question) {
      const res = await toggleCpriBookmark({ targetType: "QUESTION", targetId: item.question.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
    }
    if (item.currentAffair) {
      const res = await toggleCpriBookmark({ targetType: "CURRENT_AFFAIR", targetId: item.currentAffair.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
    }
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    toast.success("Bookmark removed.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              filter === c
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-white/10 text-muted-foreground hover:text-foreground"
            )}
          >
            {c === "ALL" ? "All" : c.replace("_", " ")}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 py-14 text-center">
          <BookmarkX className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">
            No bookmarks yet. Bookmark questions, facts and current-affairs items while you study.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex items-start gap-3 p-4">
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    item.type === "CPRI_QUESTION"
                      ? "bg-primary/10 text-primary"
                      : item.type === "CPRI_CURRENT_AFFAIR"
                        ? "bg-red-500/10 text-red-500"
                        : "bg-amber-500/10 text-amber-500"
                  )}
                >
                  {item.type === "CPRI_QUESTION" ? (
                    <ListChecks className="h-4 w-4" />
                  ) : item.type === "CPRI_CURRENT_AFFAIR" ? (
                    <Newspaper className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  {item.question ? (
                    <>
                      <p className="text-sm font-medium leading-snug">{item.question.text}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {item.question.topicName && <Badge variant="outline">{item.question.topicName}</Badge>}
                        {item.category !== "DEFAULT" && (
                          <Badge variant="secondary">{item.category.replace("_", " ")}</Badge>
                        )}
                        <Link
                          href={`/cpri-ga/practice?questionId=${item.question.id}`}
                          className="text-xs text-primary hover:underline"
                        >
                          Open question
                        </Link>
                        <Link
                          href={`/cpri-ga/learn?kpId=${item.question.knowledgePointId}`}
                          className="text-xs text-muted-foreground hover:underline"
                        >
                          View fact
                        </Link>
                      </div>
                    </>
                  ) : item.currentAffair ? (
                    <>
                      <p className="text-sm font-medium">{item.currentAffair.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{caCategoryLabel(item.currentAffair.category)}</Badge>
                        {item.category !== "DEFAULT" && (
                          <Badge variant="secondary">{item.category.replace("_", " ")}</Badge>
                        )}
                        <Link href="/cpri-ga/current-affairs" className="text-xs text-primary hover:underline">
                          Open
                        </Link>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Bookmark (unresolved reference)</p>
                  )}
                </div>

                <Button variant="ghost" size="icon" onClick={() => remove(item)} title="Remove bookmark">
                  <BookmarkX className="h-4 w-4 text-muted-foreground" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}