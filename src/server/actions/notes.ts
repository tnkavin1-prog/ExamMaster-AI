"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { deleteStoredFile } from "@/lib/storage";
import { extractItems } from "@/lib/extraction/extract";
import {
  createNoteTextSchema,
  updateNoteSchema,
  addExtractedItemSchema,
  updateExtractedItemSchema,
} from "@/schemas/note";

type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

/** Verify a note belongs to the current user; returns it or null. */
async function ownedNote(userId: string, noteId: string) {
  const note = await prisma.note.findUnique({ where: { id: noteId } });
  if (!note || note.userId !== userId) return null;
  return note;
}

/** Create a note from pasted text and run extraction. */
export async function createNoteFromText(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = createNoteTextSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { subjectId, title, content } = parsed.data;

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return { ok: false, error: "Subject not found." };

  const note = await prisma.note.create({
    data: {
      userId: user.id,
      subjectId,
      title,
      content,
      sourceType: "TEXT",
      extractionStatus: "PROCESSING",
    },
  });

  try {
    const { items } = await extractItems(content);
    if (items.length > 0) {
      await prisma.extractedItem.createMany({
        data: items.map((i) => ({
          noteId: note.id,
          type: i.type,
          term: i.term,
          content: i.content,
          context: i.context,
        })),
      });
    }
    await prisma.note.update({ where: { id: note.id }, data: { extractionStatus: "DONE" } });
  } catch {
    await prisma.note.update({
      where: { id: note.id },
      data: { extractionStatus: "FAILED", extractionError: "Extraction failed." },
    });
  }

  revalidatePath(`/subjects/${subject.slug}/notes`);
  return { ok: true, data: { id: note.id } };
}

/** Update a note's title/content. */
export async function updateNote(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = updateNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const note = await ownedNote(user.id, parsed.data.noteId);
  if (!note) return { ok: false, error: "Note not found." };

  await prisma.note.update({
    where: { id: note.id },
    data: { title: parsed.data.title, content: parsed.data.content },
  });

  revalidatePath(`/subjects`);
  return { ok: true };
}

/** Re-run extraction for a note (e.g. after editing content or adding a key). */
export async function reExtractNote(noteId: string): Promise<ActionResult> {
  const user = await requireUser();
  const note = await ownedNote(user.id, noteId);
  if (!note) return { ok: false, error: "Note not found." };

  await prisma.note.update({ where: { id: note.id }, data: { extractionStatus: "PROCESSING" } });
  try {
    const { items } = await extractItems(note.content);
    await prisma.extractedItem.deleteMany({ where: { noteId: note.id } });
    if (items.length > 0) {
      await prisma.extractedItem.createMany({
        data: items.map((i) => ({
          noteId: note.id,
          type: i.type,
          term: i.term,
          content: i.content,
          context: i.context,
        })),
      });
    }
    await prisma.note.update({ where: { id: note.id }, data: { extractionStatus: "DONE" } });
  } catch {
    await prisma.note.update({
      where: { id: note.id },
      data: { extractionStatus: "FAILED", extractionError: "Extraction failed." },
    });
    return { ok: false, error: "Extraction failed. Please try again." };
  }

  revalidatePath(`/subjects`);
  return { ok: true };
}

/** Delete a note (cascades to extracted items) and remove its file. */
export async function deleteNote(noteId: string): Promise<ActionResult> {
  const user = await requireUser();
  const note = await ownedNote(user.id, noteId);
  if (!note) return { ok: false, error: "Note not found." };

  await deleteStoredFile(note.storedFilePath);
  await prisma.note.delete({ where: { id: note.id } });

  revalidatePath(`/subjects`);
  return { ok: true };
}

/** Add a new extracted item to a note. */
export async function addExtractedItem(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = addExtractedItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const note = await ownedNote(user.id, parsed.data.noteId);
  if (!note) return { ok: false, error: "Note not found." };

  await prisma.extractedItem.create({
    data: {
      noteId: note.id,
      type: parsed.data.type,
      term: parsed.data.term ?? null,
      content: parsed.data.content,
      context: parsed.data.context ?? null,
    },
  });

  revalidatePath(`/subjects`);
  return { ok: true };
}

/** Update an extracted item (ownership verified through its note). */
export async function updateExtractedItem(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = updateExtractedItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const item = await prisma.extractedItem.findUnique({
    where: { id: parsed.data.itemId },
    include: { note: true },
  });
  if (!item || item.note.userId !== user.id) return { ok: false, error: "Item not found." };

  await prisma.extractedItem.update({
    where: { id: item.id },
    data: {
      type: parsed.data.type,
      term: parsed.data.term ?? null,
      content: parsed.data.content,
      context: parsed.data.context ?? null,
    },
  });

  revalidatePath(`/subjects`);
  return { ok: true };
}

/** Delete an extracted item (ownership verified through its note). */
export async function deleteExtractedItem(itemId: string): Promise<ActionResult> {
  const user = await requireUser();
  const item = await prisma.extractedItem.findUnique({
    where: { id: itemId },
    include: { note: true },
  });
  if (!item || item.note.userId !== user.id) return { ok: false, error: "Item not found." };

  await prisma.extractedItem.delete({ where: { id: item.id } });

  revalidatePath(`/subjects`);
  return { ok: true };
}
