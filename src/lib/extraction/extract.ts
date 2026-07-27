import { z } from "zod";
import { isGeminiEnabled, generateJSON } from "@/lib/ai/gemini";
import { ruleBasedExtract } from "./rule-based";

export const EXTRACTED_TYPES = [
  "FACT",
  "DATE",
  "NAME",
  "DEFINITION",
  "CONCEPT",
  "FORMULA",
  "EXAM_INFO",
] as const;

export type ExtractedType = (typeof EXTRACTED_TYPES)[number];

export interface ExtractedDraft {
  type: ExtractedType;
  term: string | null;
  content: string;
  context: string | null;
}

const geminiItemSchema = z.object({
  type: z.enum(EXTRACTED_TYPES),
  term: z.string().nullish(),
  content: z.string().min(1),
  context: z.string().nullish(),
});
const geminiArraySchema = z.array(geminiItemSchema);

// Gemini works on a bounded slice of text to stay within free-tier limits.
const MAX_CHARS_FOR_AI = 12000;

function buildPrompt(text: string): string {
  return `You are an expert tutor for Indian competitive exams (SSC, RRB, Banking, UPSC).
From the study material below, extract the most exam-relevant items.

Return ONLY a JSON array. Each element must be:
{
  "type": one of "FACT" | "DATE" | "NAME" | "DEFINITION" | "CONCEPT" | "FORMULA" | "EXAM_INFO",
  "term": short key/label (e.g. the word defined, the person/place, the formula name) or null,
  "content": the fact/definition/value as a clear, self-contained statement,
  "context": the original sentence it came from or null
}

Rules:
- Prefer items likely to be asked in exams.
- DATE = historical dates/years/events. NAME = important people/places/organisations.
- DEFINITION = term + its meaning. CONCEPT = principles, laws, acts, theories.
- FORMULA = mathematical/scientific formulas. EXAM_INFO = tips, mnemonics, key takeaways.
- Extract 15-40 high-quality items. No duplicates. No commentary outside the JSON.

STUDY MATERIAL:
"""
${text.slice(0, MAX_CHARS_FOR_AI)}
"""`;
}

export type ExtractionMode = "gemini" | "rule-based";

export interface ExtractionResult {
  mode: ExtractionMode;
  items: ExtractedDraft[];
}

/**
 * Extract structured study items from text.
 * Uses Gemini when configured; otherwise falls back to the offline extractor.
 */
export async function extractItems(text: string): Promise<ExtractionResult> {
  if (isGeminiEnabled()) {
    const raw = await generateJSON<unknown>(buildPrompt(text));
    const parsed = geminiArraySchema.safeParse(raw);
    if (parsed.success && parsed.data.length > 0) {
      return {
        mode: "gemini",
        items: parsed.data.map((i) => ({
          type: i.type,
          term: i.term ?? null,
          content: i.content,
          context: i.context ?? null,
        })),
      };
    }
    // Gemini failed or returned nothing usable — fall through to rule-based.
  }

  return { mode: "rule-based", items: ruleBasedExtract(text) };
}
