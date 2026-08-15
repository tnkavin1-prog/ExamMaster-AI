import { cn } from "@/lib/utils";
import {
  DIFFICULTY_META,
  CA_CATEGORY_META,
  READINESS_LEVELS,
} from "@/lib/cpri/constants";
import type { Difficulty } from "@/lib/cpri/constants";

export function difficultyLabel(d: string) {
  return DIFFICULTY_META[d as Difficulty]?.label ?? d;
}

export function difficultyBadgeCls(d: string) {
  return DIFFICULTY_META[d as Difficulty]?.color ?? "text-muted-foreground";
}

export function caCategoryLabel(cat: string) {
  return CA_CATEGORY_META[cat]?.label ?? cat;
}

export function readinessLabel(score: number) {
  const level = READINESS_LEVELS.find((l) => score >= l.min && score <= l.max);
  return level ?? READINESS_LEVELS[0];
}

export function readinessBar(score: number) {
  return cn(
    "h-2.5 rounded-full bg-gradient-to-r",
    score >= 85
      ? "from-emerald-500 to-green-400"
      : score >= 60
        ? "from-lime-500 to-amber-400"
        : score >= 40
          ? "from-amber-500 to-orange-400"
          : "from-rose-500 to-red-400"
  );
}

export function masteryPct(masteryScore: number) {
  return Math.max(0, Math.min(100, masteryScore));
}

export function formatDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function timeAgo(d: Date | string | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
}