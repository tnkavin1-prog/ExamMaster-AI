"use client";

import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MOCK_QUESTION_COUNTS } from "@/lib/cpri/constants";

interface ModuleOpt {
  id: string;
  name: string;
}
interface TopicOpt {
  id: string;
  name: string;
}

const SCOPES = [
  { value: "all", label: "All questions" },
  { value: "new", label: "New questions" },
  { value: "weak", label: "Weak questions" },
  { value: "incorrect", label: "Incorrect questions" },
  { value: "bookmarked", label: "Bookmarked" },
  { value: "unattempted", label: "Unattempted" },
  { value: "attempted", label: "Previously attempted" },
  { value: "pyq", label: "PYQ / Exam-pattern" },
  { value: "random", label: "Random" },
];

const DIFFICULTIES = ["", "EASY", "MEDIUM", "HARD", "VERY_HARD"];

export function PracticeFilters({
  modules,
  topics,
  initialParams,
}: {
  modules: ModuleOpt[];
  topics: TopicOpt[];
  initialParams: { count: string | null; moduleId: string | null; topicId: string | null; difficulty: string | null; scope: string | null };
}) {
  const router = useRouter();

  const setParam = (key: string, value: string) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    url.searchParams.set("count", initialParams.count ?? "25");
    router.push(url.pathname + url.search);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={initialParams.scope ?? "all"}
        onChange={(e) => setParam("scope", e.target.value)}
        className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
      >
        {SCOPES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      <select
        value={initialParams.moduleId ?? ""}
        onChange={(e) => {
          const url = new URL(window.location.href);
          if (e.target.value) url.searchParams.set("moduleId", e.target.value);
          else url.searchParams.delete("moduleId");
          url.searchParams.delete("topicId");
          router.push(url.pathname + url.search);
        }}
        className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
      >
        <option value="">All modules</option>
        {modules.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>

      <select
        value={initialParams.topicId ?? ""}
        onChange={(e) => setParam("topicId", e.target.value)}
        className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
      >
        <option value="">All topics</option>
        {topics.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>

      <select
        value={initialParams.difficulty ?? ""}
        onChange={(e) => setParam("difficulty", e.target.value)}
        className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
      >
        {DIFFICULTIES.map((d) => (
          <option key={d} value={d}>
            {d ? d : "All difficulty"}
          </option>
        ))}
      </select>

      <select
        value={initialParams.count ?? "25"}
        onChange={(e) => setParam("count", e.target.value)}
        className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
      >
        {MOCK_QUESTION_COUNTS.map((c) => (
          <option key={c} value={c}>
            {c} questions
          </option>
        ))}
      </select>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push("/cpri-ga/practice")}
        title="Reset filters"
      >
        <RotateCcw className="h-4 w-4" />
      </Button>
    </div>
  );
}