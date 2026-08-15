// ============================================================================
// CPRI GA Engine - Learning Page (client)
// Knowledge point study card with active recall.
// ============================================================================

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { recordRecall, toggleCpriBookmark } from "@/server/actions/cpri-ga";
import { difficultyBadgeCls, difficultyLabel, masteryPct } from "@/lib/cpri/ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface KPMastery {
  masteryScore: number;
  nextReviewAt: string | null;
}

interface KP {
  id: string;
  code: string;
  title: string;
  coreFact: string;
  explanation: string | null;
  relatedFacts: string[] | null;
  memoryHook: string | null;
  examTrap: string | null;
  whyItMatters: string | null;
  difficulty: string;
  importance: number;
  cpriRelevance: number;
  mastery: KPMastery | null;
  topicName: string;
  moduleId: string;
  questionCount: number;
}

interface LearnProps {
  initialKps: KP[];
  topicName: string;
}

type Rating = "KNOW" | "UNSURE" | "DONT_KNOW";

export function LearnClient({ initialKps, topicName }: LearnProps) {
  const router = useRouter();
  const [kps, setKps] = useState(initialKps);
  const [index, setIndex] = useState(0);
  const [recallMode, setRecallMode] = useState(false);
  const [rated, setRated] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const rateInFlight = useRef(false);

  const kp = kps[index];

  const next = () => {
    if (index < kps.length - 1) {
      setIndex(index + 1);
      setRecallMode(false);
      setRated(false);
      setBookmarked(false);
    } else {
      toast.success("Topic complete. Moving to syllabus.");
      router.push("/cpri-ga/syllabus");
    }
  };

  const handleRating = async (rating: Rating) => {
    if (!kp || rated || rateInFlight.current) return;
    rateInFlight.current = true;
    const res = await recordRecall({ knowledgePointId: kp.id, rating });
    rateInFlight.current = false;
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setRated(true);
    setKps((prev) =>
      prev.map((k) =>
        k.id === kp.id
          ? {
              ...k,
              mastery: {
                masteryScore:
                  rating === "KNOW"
                    ? Math.min(100, (k.mastery?.masteryScore ?? 0) + 30)
                    : k.mastery?.masteryScore ?? 0,
                nextReviewAt: res.data?.nextReviewAt ?? null,
              },
            }
          : k
      )
    );
  };

  const handleBookmark = async () => {
    if (!kp) return;
    const res = await toggleCpriBookmark({ targetType: "FACT", targetId: kp.id });
    if (res.ok) {
      setBookmarked(!bookmarked);
      toast.success(!bookmarked ? "Fact bookmarked." : "Bookmark removed.");
    }
  };

  if (!kp) {
    return (
      <div className="py-20 text-center text-muted-foreground">
        No knowledge points here yet. Content is being prepared.
      </div>
    );
  }

  const related = Array.isArray(kp.relatedFacts) ? kp.relatedFacts : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{topicName}</Badge>
        <Badge variant="outline" className={difficultyBadgeCls(kp.difficulty)}>
          {difficultyLabel(kp.difficulty)}
        </Badge>
        <Badge variant="outline" className="border-primary/30 text-primary">
          CPRI relevance {kp.cpriRelevance}/5
        </Badge>
        {kp.mastery && kp.mastery.masteryScore > 0 && (
          <Badge variant="secondary">Mastery {masteryPct(kp.mastery.masteryScore)}%</Badge>
        )}
        <Badge variant="outline">{kp.questionCount} questions</Badge>
        <Button variant="ghost" size="icon" className="ml-auto" onClick={handleBookmark} title="Bookmark">
          <Bookmark className={cn("h-4 w-4", bookmarked && "fill-amber-500 text-amber-500")} />
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${((index + 1) / kps.length) * 100}%` }}
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {index + 1}/{kps.length}
        </span>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {kp.code} - Knowledge Point
        </p>
        <h2 className="mt-1 text-xl font-bold tracking-tight">{kp.title}</h2>

        <div className="mt-4 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Fact</p>
            <p className="mt-1 leading-relaxed">{kp.coreFact}</p>
          </div>

          {kp.whyItMatters && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Why it matters
              </p>
              <p className="mt-1 text-sm">{kp.whyItMatters}</p>
            </div>
          )}

          {kp.explanation && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Explanation
              </p>
              <p className="mt-1 text-sm leading-relaxed">{kp.explanation}</p>
            </div>
          )}

          {kp.memoryHook && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                Memory hook
              </p>
              <p className="mt-1 text-sm">{kp.memoryHook}</p>
            </div>
          )}

          {related.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Related facts
              </p>
              <ul className="mt-1 space-y-1">
                {related.map((r, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span className="text-primary">*</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {kp.examTrap && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-500">
                Exam trap
              </p>
              <p className="mt-1 text-sm">{kp.examTrap}</p>
            </div>
          )}
        </div>
      </div>

      {!recallMode ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setRecallMode(true)}>
            <Eye className="mr-2 h-4 w-4" /> Active Recall
          </Button>
          <Button variant="outline" onClick={next}>
            Skip
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 p-4">
            <EyeOff className="h-4 w-4 text-primary" />
            <p className="text-sm">
              Answer hidden. Try to recall: <span className="font-medium">{kp.title}</span>
            </p>
          </div>
          {rated ? (
            <Button onClick={next} className="w-full sm:w-auto">
              Next fact
            </Button>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Button onClick={() => handleRating("DONT_KNOW")} variant="destructive">
                I don't know
              </Button>
              <Button onClick={() => handleRating("UNSURE")} variant="outline">
                I'm unsure
              </Button>
              <Button onClick={() => handleRating("KNOW")} className="bg-green-600 hover:bg-green-700">
                I know
              </Button>
            </div>
          )}
          {rated && (
            <button onClick={() => setRecallMode(false)} className="text-xs text-muted-foreground underline">
              Show fact again
            </button>
          )}
        </div>
      )}
    </div>
  );
}