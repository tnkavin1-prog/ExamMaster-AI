import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../../types";

function localize(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "en" in (t as Record<string, unknown>)) return (t as Record<string, string>).en;
  return String(t ?? "");
}

const FORBIDDEN_PHRASES = [
  /the answer is/i,
  /as we can see/i,
  /it is clear that/i,
  /obviously/i,
  /clearly,/i,
  /the correct option is/i,
  /hence, the correct/i,
  /thus, we can conclude/i,
  /we can observe/i,
  /as shown in the/i,
  /from the above/i,
  /in the given question/i,
  /let us/i,
  /here's how/i,
];

const SSC_REQUIRED_PATTERNS = [
  /Select the (related|correct|missing|odd|next)/i,
  /Which of the following/i,
  /Find the (odd one out|missing|next)/i,
  /In a certain code/i,
  /Pointing to a/i,
  /How many/i,
  /What will come/i,
  /Arrange the following/i,
  /In the following/i,
  /Direction/i,
];

export const sscAuthenticityValidator: TopicValidator = {
  generatorIds: ["*"],
  validate: (q: QuestionInstance, _ctx?: GenContext): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    const prompt = localize(q.prompt);
    const exp = localize(q.explanation);

    for (const forbidden of FORBIDDEN_PHRASES) {
      if (forbidden.test(prompt)) {
        warnings.push(`SSC-Authenticity: Prompt contains forbidden phrase: "${forbidden.source}"`);
      }
      if (forbidden.test(exp)) {
        warnings.push(`SSC-Authenticity: Explanation contains forbidden phrase: "${forbidden.source}"`);
      }
    }

    for (const opt of q.options) {
      const optText = opt.text ? localize(opt.text) : "";
      if (/all of the above|none of the above/i.test(optText)) {
        warnings.push(`SSC-Authenticity: Option "${opt.id}" uses "All/None of the above" — not SSC style`);
      }
    }

    if (q.shortcut) {
      const sc = localize(q.shortcut);
      for (const forbidden of FORBIDDEN_PHRASES) {
        if (forbidden.test(sc)) {
          warnings.push(`SSC-Authenticity: Shortcut contains forbidden phrase: "${forbidden.source}"`);
        }
      }
    }

    const hasValidStart = SSC_REQUIRED_PATTERNS.some((p) => p.test(prompt));
    if (!hasValidStart) {
      warnings.push("SSC-Authenticity: Prompt doesn't match any standard SSC phrasing pattern");
    }

    return { valid: errors.length === 0, errors, warnings };
  },
};
