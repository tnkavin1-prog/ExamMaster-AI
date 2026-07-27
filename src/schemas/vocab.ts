import { z } from "zod";

const stringArray = z.array(z.string().max(60)).max(10);

export const vocabWordSchema = z.object({
  word: z.string().min(1, "Word is required.").max(80),
  meaning: z.string().min(1, "Meaning is required.").max(1000),
  pronunciation: z.string().max(120).nullish(),
  partOfSpeech: z.string().max(40).nullish(),
  rootWord: z.string().max(120).nullish(),
  synonyms: stringArray.optional(),
  antonyms: stringArray.optional(),
  exampleSentence: z.string().max(500).nullish(),
  memoryTrick: z.string().max(500).nullish(),
  tamilMeaning: z.string().max(500).nullish(),
  hindiMeaning: z.string().max(500).nullish(),
});

export const addVocabWordSchema = vocabWordSchema.extend({
  subjectId: z.string().nullish(),
  noteId: z.string().nullish(),
});

export const updateVocabWordSchema = vocabWordSchema.extend({
  id: z.string().min(1),
});

export const generateVocabSchema = z.object({
  noteId: z.string().min(1),
  count: z.number().int().min(5).max(30).default(15),
});

export const reviewWordSchema = z.object({
  id: z.string().min(1),
  rating: z.enum(["again", "hard", "good", "easy"]),
});

export type AddVocabWordInput = z.infer<typeof addVocabWordSchema>;
export type UpdateVocabWordInput = z.infer<typeof updateVocabWordSchema>;
export type ReviewWordInput = z.infer<typeof reviewWordSchema>;
