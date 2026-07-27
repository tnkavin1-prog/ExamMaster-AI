import { z } from "zod";
import { isGeminiEnabled, generateJSON } from "@/lib/ai/gemini";

export interface VocabDraft {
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
}

const geminiVocabSchema = z.object({
  word: z.string().min(1),
  meaning: z.string().min(1),
  pronunciation: z.string().nullish(),
  partOfSpeech: z.string().nullish(),
  rootWord: z.string().nullish(),
  synonyms: z.array(z.string()).nullish(),
  antonyms: z.array(z.string()).nullish(),
  exampleSentence: z.string().nullish(),
  memoryTrick: z.string().nullish(),
  tamilMeaning: z.string().nullish(),
  hindiMeaning: z.string().nullish(),
});
const geminiVocabArray = z.array(geminiVocabSchema);

const MAX_CHARS = 12000;

function buildPrompt(text: string, maxWords: number): string {
  return `You are an expert English vocabulary tutor for Indian competitive exam aspirants.
From the study material below, pick the ${maxWords} most useful / difficult / exam-relevant
English words (prefer words a student is likely NOT to know).

Return ONLY a JSON array. Each element:
{
  "word": the word (lowercase unless a proper noun),
  "meaning": clear, simple English meaning,
  "pronunciation": simple phonetic respelling (e.g. "uh-BUN-dunt") or null,
  "partOfSpeech": noun/verb/adjective/adverb etc or null,
  "rootWord": origin/root (e.g. "Latin: abundare") or null,
  "synonyms": array of up to 4 synonyms,
  "antonyms": array of up to 4 antonyms,
  "exampleSentence": a sentence using the word in an exam-appropriate context,
  "memoryTrick": a short mnemonic to remember it,
  "tamilMeaning": the meaning in Tamil script,
  "hindiMeaning": the meaning in Hindi (Devanagari) script
}

Rules: no duplicates; real words only; fill EVERY field (use null only if truly impossible);
tamilMeaning and hindiMeaning are REQUIRED in their native scripts. No prose outside the JSON.

STUDY MATERIAL:
"""
${text.slice(0, MAX_CHARS)}
"""`;
}

export type VocabMode = "gemini" | "rule-based";

export interface VocabResult {
  mode: VocabMode;
  words: VocabDraft[];
}

function normalize(d: z.infer<typeof geminiVocabSchema>): VocabDraft {
  return {
    word: d.word.trim(),
    meaning: d.meaning.trim(),
    pronunciation: d.pronunciation?.trim() || null,
    partOfSpeech: d.partOfSpeech?.trim() || null,
    rootWord: d.rootWord?.trim() || null,
    synonyms: (d.synonyms ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 6),
    antonyms: (d.antonyms ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 6),
    exampleSentence: d.exampleSentence?.trim() || null,
    memoryTrick: d.memoryTrick?.trim() || null,
    tamilMeaning: d.tamilMeaning?.trim() || null,
    hindiMeaning: d.hindiMeaning?.trim() || null,
  };
}

// Common English stopwords to skip in the offline extractor.
const STOPWORDS = new Set(
  "the of and a to in is was he for it with as his on be at by i this had not are but from or have an they which one you were her all she there would their we him been has when who will more no if out so said what up its about into than them can only other new some could time these two may then do first any my now such like our over man me even most made after also did many before must through back years where much your way well down should because each just those people mr how too little state good very make world still see own work men day get here old life both between under three never know same last another while us off might great old year come since against go came right used take three states himself few house use during without again place american around however home small found mrs thought went say part once general high upon school every don does got united left number course war until always away something fact though water less public put thing almost hand enough far took head yet government system better set told nothing night end why called didn eyes find going look asked later knew".split(
    " "
  )
);

/** Offline fallback: pick longer, less-common words and build basic cards. */
function ruleBasedVocab(text: string, maxWords: number): VocabDraft[] {
  const freq = new Map<string, number>();
  const tokens = text.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  for (const t of tokens) {
    if (STOPWORDS.has(t)) continue;
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }
  // Prefer longer words that appear a few times (likely meaningful terms).
  const ranked = [...freq.entries()]
    .filter(([w]) => w.length >= 6)
    .sort((a, b) => b[0].length + b[1] - (a[0].length + a[1]))
    .slice(0, maxWords);

  return ranked.map(([word]) => ({
    word,
    meaning: `Key term from your notes: "${word}". Add a precise meaning, or add a Gemini API key for automatic definitions.`,
    pronunciation: null,
    partOfSpeech: null,
    rootWord: null,
    synonyms: [],
    antonyms: [],
    exampleSentence: null,
    memoryTrick: null,
    tamilMeaning: null,
    hindiMeaning: null,
  }));
}

/** Generate vocabulary cards from text. Uses Gemini when configured. */
export async function generateVocabulary(
  text: string,
  maxWords = 15
): Promise<VocabResult> {
  if (isGeminiEnabled()) {
    const raw = await generateJSON<unknown>(buildPrompt(text, maxWords));
    const parsed = geminiVocabArray.safeParse(raw);
    if (parsed.success && parsed.data.length > 0) {
      // De-duplicate by word.
      const seen = new Set<string>();
      const words: VocabDraft[] = [];
      for (const d of parsed.data) {
        const key = d.word.trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        words.push(normalize(d));
      }
      return { mode: "gemini", words };
    }
  }
  return { mode: "rule-based", words: ruleBasedVocab(text, maxWords) };
}
