import type { ExtractedDraft, ExtractedType } from "./extract";

/** Split text into reasonably clean sentences. */
function splitSentences(text: string): string[] {
  return text
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15 && s.length < 400);
}

function uniquePush(
  out: ExtractedDraft[],
  seen: Set<string>,
  item: ExtractedDraft,
  max: number
) {
  const key = `${item.type}:${(item.term ?? item.content).toLowerCase().slice(0, 80)}`;
  if (seen.has(key)) return;
  if (out.filter((o) => o.type === item.type).length >= max) return;
  seen.add(key);
  out.push(item);
}

const YEAR = /\b(1[0-9]{3}|20[0-9]{2})\b/;
const DATE =
  /\b(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4})\b/i;
const DEFINITION = /\b(.{2,60}?)\s+(?:is|are|was|were|means|refers to|is defined as|is known as)\s+(.{8,})/i;
const FORMULA = /[A-Za-z)\]]\s*=\s*[^.=]{2,}|\b\d+\s*[×x*/+\-]\s*\d+/;
const PROPER_NAME = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b/g;
const CONCEPT_HINT =
  /\b(principle|theorem|law|act|article|amendment|doctrine|theory|rule|policy|scheme|treaty|battle|movement|revolution|dynasty|fundamental rights?)\b/i;

/**
 * Deterministic, offline extraction used when no Gemini key is configured.
 * Produces a useful (if simpler) set of study items.
 */
export function ruleBasedExtract(text: string): ExtractedDraft[] {
  const sentences = splitSentences(text);
  const out: ExtractedDraft[] = [];
  const seen = new Set<string>();

  for (const sentence of sentences) {
    // Dates
    const dateMatch = sentence.match(DATE) || sentence.match(YEAR);
    if (dateMatch) {
      uniquePush(out, seen, { type: "DATE", term: dateMatch[0], content: sentence, context: sentence }, 25);
    }

    // Definitions
    const defMatch = sentence.match(DEFINITION);
    if (defMatch) {
      const term = defMatch[1].trim().replace(/^(the|a|an)\s+/i, "");
      if (term.length <= 60) {
        uniquePush(out, seen, { type: "DEFINITION", term, content: sentence, context: sentence }, 30);
      }
    }

    // Formulas
    if (FORMULA.test(sentence)) {
      uniquePush(out, seen, { type: "FORMULA", term: null, content: sentence, context: sentence }, 20);
    }

    // Concepts
    if (CONCEPT_HINT.test(sentence)) {
      const m = sentence.match(CONCEPT_HINT);
      uniquePush(out, seen, { type: "CONCEPT", term: m ? m[0] : null, content: sentence, context: sentence }, 30);
    }

    // Names
    let nm: RegExpExecArray | null;
    PROPER_NAME.lastIndex = 0;
    while ((nm = PROPER_NAME.exec(sentence)) !== null) {
      uniquePush(out, seen, { type: "NAME", term: nm[1], content: sentence, context: sentence }, 25);
    }
  }

  // General facts: meaty sentences not already captured as something more specific.
  const capturedContexts = new Set(out.map((o) => o.context));
  for (const sentence of sentences) {
    if (capturedContexts.has(sentence)) continue;
    if (sentence.length >= 40) {
      uniquePush(out, seen, { type: "FACT", term: null, content: sentence, context: sentence }, 40);
    }
  }

  return out;
}

export const RULE_BASED_TYPES: ExtractedType[] = [
  "FACT",
  "DATE",
  "NAME",
  "DEFINITION",
  "CONCEPT",
  "FORMULA",
];
