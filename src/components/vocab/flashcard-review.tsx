"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Volume2,
  RotateCw,
  Check,
  CheckCheck,
  X,
  Brain,
  Trophy,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { reviewWord } from "@/server/actions/vocabulary";
import type { Rating } from "@/lib/spaced-repetition/sm2";
import type { VocabWordData } from "@/types/vocab";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const RATINGS: { key: Rating; label: string; icon: typeof Check; className: string }[] = [
  { key: "again", label: "Again", icon: X, className: "bg-red-500 hover:bg-red-600 text-white" },
  { key: "hard", label: "Hard", icon: Brain, className: "bg-amber-500 hover:bg-amber-600 text-white" },
  { key: "good", label: "Good", icon: Check, className: "bg-sky-500 hover:bg-sky-600 text-white" },
  { key: "easy", label: "Easy", icon: CheckCheck, className: "bg-emerald-500 hover:bg-emerald-600 text-white" },
];

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function FlashcardReview({ words }: { words: VocabWordData[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  if (words.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3 p-12 text-center">
        <Trophy className="h-10 w-10 text-emerald-500" />
        <p className="text-lg font-semibold">All caught up!</p>
        <p className="text-sm text-muted-foreground">No cards are due for review right now. Come back later.</p>
        <Button onClick={() => router.push("/vocabulary")}>Back to vocabulary</Button>
      </Card>
    );
  }

  if (index >= words.length) {
    return (
      <Card className="flex flex-col items-center gap-3 p-12 text-center">
        <Trophy className="h-12 w-12 text-amber-500" />
        <p className="text-xl font-bold">Session complete! 🎉</p>
        <p className="text-sm text-muted-foreground">You reviewed {done} card{done === 1 ? "" : "s"}.</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/vocabulary")}>
            Back
          </Button>
          <Button onClick={() => router.refresh()}>
            Review more <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    );
  }

  const card = words[index];
  const progress = Math.round((index / words.length) * 100);

  async function rate(rating: Rating) {
    if (submitting) return;
    setSubmitting(true);
    const res = await reviewWord({ id: card.id, rating });
    setSubmitting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setDone((d) => d + 1);
    setFlipped(false);
    setIndex((i) => i + 1);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Card {index + 1} of {words.length}
        </span>
        {card.timesWrong > 0 && (
          <Badge variant="destructive" className="gap-1">
            <RotateCw className="h-3 w-3" /> missed {card.timesWrong}×
          </Badge>
        )}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
        />
      </div>

      {/* Card */}
      <div className="relative min-h-[320px] [perspective:1200px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${card.id}-${flipped ? "back" : "front"}`}
            initial={{ rotateY: flipped ? -90 : 90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            exit={{ rotateY: flipped ? 90 : -90, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="[transform-style:preserve-3d]"
          >
            {!flipped ? (
              <Card
                onClick={() => setFlipped(true)}
                className="flex min-h-[320px] cursor-pointer flex-col items-center justify-center gap-3 p-8 text-center"
              >
                <div className="flex items-center gap-2">
                  <h2 className="text-4xl font-bold">{card.word}</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      speak(card.word);
                    }}
                    aria-label="Pronounce"
                  >
                    <Volume2 className="h-5 w-5" />
                  </Button>
                </div>
                {card.pronunciation && (
                  <p className="text-muted-foreground">/{card.pronunciation}/</p>
                )}
                {card.partOfSpeech && <Badge variant="secondary">{card.partOfSpeech}</Badge>}
                <p className="mt-4 text-sm text-muted-foreground">Tap to reveal meaning</p>
              </Card>
            ) : (
              <Card className="min-h-[320px] space-y-4 p-6">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Meaning</p>
                  <p className="text-lg font-medium">{card.meaning}</p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {card.tamilMeaning && (
                    <Info label="Tamil">{card.tamilMeaning}</Info>
                  )}
                  {card.hindiMeaning && (
                    <Info label="Hindi">{card.hindiMeaning}</Info>
                  )}
                  {card.synonyms.length > 0 && (
                    <Info label="Synonyms">{card.synonyms.join(", ")}</Info>
                  )}
                  {card.antonyms.length > 0 && (
                    <Info label="Antonyms">{card.antonyms.join(", ")}</Info>
                  )}
                  {card.rootWord && <Info label="Root">{card.rootWord}</Info>}
                </div>

                {card.exampleSentence && (
                  <Info label="Example">
                    <span className="italic">&ldquo;{card.exampleSentence}&rdquo;</span>
                  </Info>
                )}
                {card.memoryTrick && (
                  <div className="rounded-lg bg-primary/5 p-3">
                    <p className="text-xs uppercase tracking-wide text-primary">Memory trick</p>
                    <p className="text-sm">{card.memoryTrick}</p>
                  </div>
                )}
              </Card>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Controls */}
      {!flipped ? (
        <Button className="w-full" size="lg" onClick={() => setFlipped(true)}>
          Show answer
        </Button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map((r) => (
            <Button
              key={r.key}
              size="lg"
              disabled={submitting}
              onClick={() => rate(r.key)}
              className={r.className}
            >
              <r.icon className="h-4 w-4" />
              <span className="hidden sm:inline">{r.label}</span>
            </Button>
          ))}
        </div>
      )}
      {flipped && (
        <p className="text-center text-xs text-muted-foreground">
          &ldquo;Again&rdquo; brings this word back soon · &ldquo;Easy&rdquo; pushes it further out
        </p>
      )}
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm">{children}</p>
    </div>
  );
}
