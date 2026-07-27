"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { generateVocabulary } from "@/lib/ai/vocabulary";
import { sm2, RATING_TO_QUALITY } from "@/lib/spaced-repetition/sm2";
import {
  addVocabWordSchema,
  updateVocabWordSchema,
  generateVocabSchema,
  reviewWordSchema,
} from "@/schemas/vocab";

type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

/** Generate vocabulary cards from a note's content (AI or offline). */
export async function generateVocabFromNote(input: unknown): Promise<ActionResult<{ added: number; mode: string }>> {
  const user = await requireUser();
  const parsed = generateVocabSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const note = await prisma.note.findUnique({ where: { id: parsed.data.noteId } });
  if (!note || note.userId !== user.id) return { ok: false, error: "Note not found." };

  const { mode, words } = await generateVocabulary(note.content, parsed.data.count);
  if (words.length === 0) return { ok: false, error: "No suitable words found in this note." };

  // Skip words this user already has (case-insensitive) for the same subject.
  const existing = await prisma.vocabularyWord.findMany({
    where: { userId: user.id },
    select: { word: true },
  });
  const have = new Set(existing.map((e) => e.word.toLowerCase()));

  const toCreate = words.filter((w) => !have.has(w.word.toLowerCase()));
  if (toCreate.length === 0) return { ok: false, error: "All generated words are already in your vocabulary." };

  await prisma.vocabularyWord.createMany({
    data: toCreate.map((w) => ({
      userId: user.id,
      subjectId: note.subjectId,
      noteId: note.id,
      word: w.word,
      meaning: w.meaning,
      pronunciation: w.pronunciation,
      partOfSpeech: w.partOfSpeech,
      rootWord: w.rootWord,
      synonyms: w.synonyms ?? [],
      antonyms: w.antonyms ?? [],
      exampleSentence: w.exampleSentence,
      memoryTrick: w.memoryTrick,
      tamilMeaning: w.tamilMeaning,
      hindiMeaning: w.hindiMeaning,
    })),
  });

  revalidatePath("/vocabulary");
  revalidatePath(`/subjects`);
  return { ok: true, data: { added: toCreate.length, mode } };
}

/** Manually add a single vocabulary word. */
export async function addVocabWord(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = addVocabWordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  await prisma.vocabularyWord.create({
    data: {
      userId: user.id,
      subjectId: d.subjectId ?? null,
      noteId: d.noteId ?? null,
      word: d.word,
      meaning: d.meaning,
      pronunciation: d.pronunciation ?? null,
      partOfSpeech: d.partOfSpeech ?? null,
      rootWord: d.rootWord ?? null,
      synonyms: d.synonyms ?? [],
      antonyms: d.antonyms ?? [],
      exampleSentence: d.exampleSentence ?? null,
      memoryTrick: d.memoryTrick ?? null,
      tamilMeaning: d.tamilMeaning ?? null,
      hindiMeaning: d.hindiMeaning ?? null,
    },
  });

  revalidatePath("/vocabulary");
  return { ok: true };
}

/** Edit a vocabulary word. */
export async function updateVocabWord(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = updateVocabWordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const word = await prisma.vocabularyWord.findUnique({ where: { id: d.id } });
  if (!word || word.userId !== user.id) return { ok: false, error: "Word not found." };

  await prisma.vocabularyWord.update({
    where: { id: d.id },
    data: {
      word: d.word,
      meaning: d.meaning,
      pronunciation: d.pronunciation ?? null,
      partOfSpeech: d.partOfSpeech ?? null,
      rootWord: d.rootWord ?? null,
      synonyms: d.synonyms ?? [],
      antonyms: d.antonyms ?? [],
      exampleSentence: d.exampleSentence ?? null,
      memoryTrick: d.memoryTrick ?? null,
      tamilMeaning: d.tamilMeaning ?? null,
      hindiMeaning: d.hindiMeaning ?? null,
    },
  });

  revalidatePath("/vocabulary");
  return { ok: true };
}

/** Delete a vocabulary word. */
export async function deleteVocabWord(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const word = await prisma.vocabularyWord.findUnique({ where: { id } });
  if (!word || word.userId !== user.id) return { ok: false, error: "Word not found." };

  await prisma.vocabularyWord.delete({ where: { id } });
  revalidatePath("/vocabulary");
  return { ok: true };
}

/**
 * Record a flashcard review: apply SM-2 scheduling, update stats, log it.
 * Wrong answers (rating "again") reset the streak and resurface the word soon.
 */
export async function reviewWord(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = reviewWordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const word = await prisma.vocabularyWord.findUnique({ where: { id: parsed.data.id } });
  if (!word || word.userId !== user.id) return { ok: false, error: "Word not found." };

  const quality = RATING_TO_QUALITY[parsed.data.rating];
  const result = sm2(
    {
      easeFactor: word.easeFactor,
      intervalDays: word.intervalDays,
      repetitions: word.repetitions,
      lapses: word.lapses,
    },
    quality
  );

  await prisma.$transaction([
    prisma.vocabularyWord.update({
      where: { id: word.id },
      data: {
        easeFactor: result.easeFactor,
        intervalDays: result.intervalDays,
        repetitions: result.repetitions,
        lapses: result.lapses,
        nextReviewAt: result.nextReviewAt,
        lastReviewedAt: new Date(),
        timesSeen: { increment: 1 },
        timesCorrect: { increment: result.wasCorrect ? 1 : 0 },
        timesWrong: { increment: result.wasCorrect ? 0 : 1 },
      },
    }),
    prisma.reviewLog.create({
      data: {
        vocabularyWordId: word.id,
        userId: user.id,
        quality,
        wasCorrect: result.wasCorrect,
      },
    }),
  ]);

  revalidatePath("/vocabulary");
  return { ok: true };
}
