"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const toggleSchema = z.object({
  type: z.enum(["QUESTION", "WORD", "NOTE", "CONCEPT", "EXPLANATION"]),
  questionId: z.string().nullish(),
  noteRefId: z.string().nullish(),
  vocabularyWordId: z.string().nullish(),
  extractedItemId: z.string().nullish(),
});

/** Toggle a bookmark on/off for the given target. Returns the new state. */
export async function toggleBookmark(input: unknown): Promise<ActionResult<{ bookmarked: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const parsed = toggleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid bookmark." };
  const d = parsed.data;

  const existing = await prisma.bookmark.findFirst({
    where: {
      userId: user.id,
      type: d.type,
      questionId: d.questionId ?? undefined,
      noteRefId: d.noteRefId ?? undefined,
      vocabularyWordId: d.vocabularyWordId ?? undefined,
      extractedItemId: d.extractedItemId ?? undefined,
    },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { id: existing.id } });
    revalidatePath("/bookmarks");
    return { ok: true, data: { bookmarked: false } };
  }

  await prisma.bookmark.create({
    data: {
      userId: user.id,
      type: d.type,
      questionId: d.questionId ?? null,
      noteRefId: d.noteRefId ?? null,
      vocabularyWordId: d.vocabularyWordId ?? null,
      extractedItemId: d.extractedItemId ?? null,
    },
  });
  revalidatePath("/bookmarks");
  return { ok: true, data: { bookmarked: true } };
}

export async function removeBookmark(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const bm = await prisma.bookmark.findUnique({ where: { id } });
  if (!bm || bm.userId !== user.id) return { ok: false, error: "Bookmark not found." };
  await prisma.bookmark.delete({ where: { id } });
  revalidatePath("/bookmarks");
  return { ok: true };
}
