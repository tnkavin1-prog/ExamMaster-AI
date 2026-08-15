// ============================================================================
// CPRI GA Engine - Flashcard / Active Recall (client)
// QUESTION -> REVEAL -> EASY | GOOD | HARD | FORGOT
// ============================================================================

"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { rateRevisionCard } from "@/server/actions/cpri-ga";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface CardData {
  knowledgePointId: string;
  title: string;
  coreFact: string;
  topicName: string;
  moduleName: string;
  cpriRelevance: number;
  cardType: string;
  prompt: string | null;
}

interface FlashcardClientProps {
  cards: CardData[];
  mode: "due" | "weak" | "forgotten" | "all";
}

type Rating = "EASY" | "GOOD" | "HARD" | "FORGOT";

export function FlashcardClient({ cards, mode }: FlashcardClientProps) {
  const [queue, setQueue] = useState(cards);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const inFlight = useRef(false);

  const card = queue[index];

  useEffect(() => {
    setQueue(cards);
    setIndex(0);
    setRevealed(false);
  }, [cards]);

  if (queue.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center">
        <p className="text-lg font-semibold">Nothing due right now.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          New facts get scheduled automatically after learning. Check back later or practice questions.
        </p>
      </div>
    );
  }

  if (!card) return null;

  const handleRating = async (rating: Rating) => {
    if (inFlight.current) return;
    inFlight.current = true;
    const res = await rateRevisionCard({ knowledgePointId: card.knowledgePointId, rating });
    inFlight.current = false;
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    if (rating === "FORGOT") {
      toast("Scheduled again shortly.", { icon: "🔄" });
    }
    if (index < queue.length - 1) {
      setIndex(index + 1);
      setRevealed(false);
    } else {
      toast.success("Revision session complete.");
      setQueue([]);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Card {index + 1} of {queue.length}
        </span>
        <Badge variant="secondary">
          {mode === "weak" ? "Weak revision" : mode === "forgotten" ? "Forgotten revision" : "Due revision"}
        </Badge>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((index + 1) / queue.length) * 100}%` }}
        />
      </div>

      <div
        className={cn(
          "rounded-2xl border p-8 shadow-sm transition-all",
          revealed ? "border-primary/30 bg-primary/5" : "border-white/10 bg-white/5"
        )}
      >
        {!revealed ? (
          <div className="space-y-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Question - think of the answer
            </p>
            <p className="text-lg font-medium leading-relaxed">
              {card.prompt ?? card.title}
            </p>
            <Button onClick={() => setRevealed(true)} className="mt-2">
              Reveal Answer
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Answer</p>
            <p className="text-lg font-medium leading-relaxed">{card.coreFact}</p>

            <div className="space-y-1 rounded-xl bg-white/5 p-3 text-sm text-muted-foreground">
              <p>
                <span className="font-semibold text-foreground">{card.title}</span> - {card.topicName} ({card.moduleName})
              </p>
              {card.cpriRelevance >= 4 && (
                <p className="text-xs text-primary">High CPRI relevance ({card.cpriRelevance}/5)</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
              <Button variant="destructive" onClick={() => handleRating("FORGOT")}>
                Forgot
              </Button>
              <Button variant="outline" onClick={() => handleRating("HARD")}>
                Hard
              </Button>
              <Button variant="outline" onClick={() => handleRating("GOOD")} className="border-green-500/30 text-green-500 hover:bg-green-500/10">
                Good
              </Button>
              <Button onClick={() => handleRating("EASY")} className="bg-green-600 hover:bg-green-700">
                Easy
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}