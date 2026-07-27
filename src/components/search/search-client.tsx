"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Search, FileText, BookMarked, ListChecks, BookOpen, Lightbulb, Loader2 } from "lucide-react";
import { globalSearch, type SearchHit } from "@/server/actions/search";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ICONS: Record<SearchHit["kind"], typeof FileText> = {
  note: FileText,
  word: BookMarked,
  question: ListChecks,
  subject: BookOpen,
  concept: Lightbulb,
};

export function SearchClient() {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searched, setSearched] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(value: string) {
    setQuery(value);
    if (value.trim().length < 2) {
      setHits([]);
      setSearched(false);
      return;
    }
    startTransition(async () => {
      const results = await globalSearch(value);
      setHits(results);
      setSearched(true);
    });
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        {pending && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
        <Input
          autoFocus
          value={query}
          onChange={(e) => run(e.target.value)}
          placeholder="Search notes, words, questions, subjects…"
          className="pl-10"
        />
      </div>

      {searched && hits.length === 0 && !pending && (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No results for &ldquo;{query}&rdquo;.
        </p>
      )}

      <div className="space-y-2">
        {hits.map((h) => {
          const Icon = ICONS[h.kind];
          return (
            <Link key={`${h.kind}-${h.id}`} href={h.href}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="flex items-start gap-3 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{h.title}</p>
                      <Badge variant="outline">{h.kind}</Badge>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{h.snippet}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
