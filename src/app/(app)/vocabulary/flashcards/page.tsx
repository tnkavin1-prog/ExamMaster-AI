import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getVocabWords } from "@/lib/vocab-queries";
import { toVocabWordData } from "@/types/vocab";
import { FlashcardReview } from "@/components/vocab/flashcard-review";

export default async function FlashcardsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Due words, hardest (most-failed) first; cap a session at 40 cards.
  const due = await getVocabWords({ userId: user.id, dueOnly: true });
  const words = due.slice(0, 40).map(toVocabWordData);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/vocabulary"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Vocabulary
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Flashcard Review</h1>
      <FlashcardReview words={words} />
    </div>
  );
}
