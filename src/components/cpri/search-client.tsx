// ============================================================================
// CPRI GA Engine - Global Search (client)
// Searches knowledge points, questions, topics, current affairs.
// ============================================================================

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, FileText, ListChecks, FolderTree, Newspaper, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { caCategoryLabel } from "@/lib/cpri/ui";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface SearchResults {
  knowledgePoints: Array<{ id: string; title: string; coreFact: string; code: string; topic: { name: string } | null }>;
  questions: Array<{ id: string; text: string; sourceType: string; knowledgePoint: { id: string; title: string }; bookmarked: boolean }>;
  topics: Array<{ id: string; name: string; code: string; module: { name: string } }>;
  currentAffairs: Array<{ id: string; title: string; category: string; eventDate: string }>;
}

export function SearchClient() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSearch = useCallback((q: string) => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      if (!q || q.length < 2) {
        setResults(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`/api/cpri/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setResults(data.results ?? null);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 300);
  }, []);

  useEffect(() => () => {
    if (debounce.current) clearTimeout(debounce.current);
  }, []);

  const total =
    (results?.knowledgePoints.length ?? 0) +
    (results?.questions.length ?? 0) +
    (results?.topics.length ?? 0) +
    (results?.currentAffairs.length ?? 0);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            runSearch(e.target.value);
          }}
          placeholder="Search facts, questions, topics, current affairs... e.g. Article 21"
          className="pl-9"
          autoFocus
        />
        {loading && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>

      {!query && (
        <p className="py-16 text-center text-sm text-muted-foreground">
          Search across all CPRI GA content: knowledge points, questions, topics and current affairs.
        </p>
      )}

      {query.length >= 2 && results && (
        <div className="space-y-5">
          <p className="text-xs text-muted-foreground">{total} results</p>

          {results.topics.length > 0 && (
            <Section title="Topics" icon={<FolderTree className="h-4 w-4" />}>
              {results.topics.map((t) => (
                <Link key={t.id} href={`/cpri-ga/learn?topicId=${t.id}`} className={rowCls}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.code} · {t.module.name}
                    </p>
                  </div>
                  <Badge variant="outline">Open topic</Badge>
                </Link>
              ))}
            </Section>
          )}

          {results.knowledgePoints.length > 0 && (
            <Section title="Knowledge points" icon={<FileText className="h-4 w-4" />}>
              {results.knowledgePoints.map((kp) => (
                <Link key={kp.id} href={`/cpri-ga/learn?kpId=${kp.id}`} className={rowCls}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{kp.title}</p>
                    <p className="line-clamp-1 text-xs text-muted-foreground">{kp.coreFact}</p>
                  </div>
                  <Badge variant="outline">{kp.topic?.name ?? kp.code}</Badge>
                </Link>
              ))}
            </Section>
          )}

          {results.questions.length > 0 && (
            <Section title="Questions" icon={<ListChecks className="h-4 w-4" />}>
              {results.questions.map((q) => (
                <Link key={q.id} href={`/cpri-ga/practice?questionId=${q.id}`} className={rowCls}>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm">{q.text}</p>
                    <p className="text-xs text-muted-foreground">
                      {q.knowledgePoint.title}
                      {q.bookmarked ? " · bookmarked" : ""}
                    </p>
                  </div>
                  {q.sourceType === "OFFICIAL_PYQ" && <Badge variant="destructive">PYQ</Badge>}
                </Link>
              ))}
            </Section>
          )}

          {results.currentAffairs.length > 0 && (
            <Section title="Current affairs" icon={<Newspaper className="h-4 w-4" />}>
              {results.currentAffairs.map((ca) => (
                <Link key={ca.id} href="/cpri-ga/current-affairs" className={rowCls}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{ca.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {caCategoryLabel(ca.category)} · {new Date(ca.eventDate).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              ))}
            </Section>
          )}

          {total === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No results for "{query}". Try a different term.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const rowCls =
  "flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 transition-colors hover:border-primary/30 hover:bg-white/10";

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {icon}
        {title}
      </div>
      <div className={cn("space-y-2")}>{children}</div>
    </div>
  );
}