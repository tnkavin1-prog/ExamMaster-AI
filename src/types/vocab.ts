export interface VocabWordData {
  id: string;
  word: string;
  meaning: string;
  pronunciation: string | null;
  partOfSpeech: string | null;
  rootWord: string | null;
  synonyms: string[];
  antonyms: string[];
  exampleSentence: string | null;
  memoryTrick: string | null;
  tamilMeaning: string | null;
  hindiMeaning: string | null;
  timesSeen: number;
  timesCorrect: number;
  timesWrong: number;
  repetitions: number;
}

/** Coerce a Prisma vocab row (Json fields are `unknown`) into VocabWordData. */
export function toVocabWordData(row: {
  id: string;
  word: string;
  meaning: string;
  pronunciation: string | null;
  partOfSpeech: string | null;
  rootWord: string | null;
  synonyms: unknown;
  antonyms: unknown;
  exampleSentence: string | null;
  memoryTrick: string | null;
  tamilMeaning: string | null;
  hindiMeaning: string | null;
  timesSeen: number;
  timesCorrect: number;
  timesWrong: number;
  repetitions: number;
}): VocabWordData {
  const asArray = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  return {
    id: row.id,
    word: row.word,
    meaning: row.meaning,
    pronunciation: row.pronunciation,
    partOfSpeech: row.partOfSpeech,
    rootWord: row.rootWord,
    synonyms: asArray(row.synonyms),
    antonyms: asArray(row.antonyms),
    exampleSentence: row.exampleSentence,
    memoryTrick: row.memoryTrick,
    tamilMeaning: row.tamilMeaning,
    hindiMeaning: row.hindiMeaning,
    timesSeen: row.timesSeen,
    timesCorrect: row.timesCorrect,
    timesWrong: row.timesWrong,
    repetitions: row.repetitions,
  };
}
