import { z } from "zod";
import { EXTRACTED_TYPES } from "@/lib/extraction/extract";

export const createNoteTextSchema = z.object({
  subjectId: z.string().min(1, "Subject is required."),
  title: z.string().min(2, "Title must be at least 2 characters.").max(150),
  content: z.string().min(20, "Please enter at least 20 characters of notes."),
});

export const updateNoteSchema = z.object({
  noteId: z.string().min(1),
  title: z.string().min(2).max(150),
  content: z.string().min(1),
});

export const extractedItemSchema = z.object({
  type: z.enum(EXTRACTED_TYPES),
  term: z.string().max(200).nullish(),
  content: z.string().min(1, "Content is required.").max(2000),
  context: z.string().max(2000).nullish(),
});

export const addExtractedItemSchema = extractedItemSchema.extend({
  noteId: z.string().min(1),
});

export const updateExtractedItemSchema = extractedItemSchema.extend({
  itemId: z.string().min(1),
});

export type CreateNoteTextInput = z.infer<typeof createNoteTextSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type AddExtractedItemInput = z.infer<typeof addExtractedItemSchema>;
export type UpdateExtractedItemInput = z.infer<typeof updateExtractedItemSchema>;
