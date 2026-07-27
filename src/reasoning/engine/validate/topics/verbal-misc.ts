import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../../types";

function localize(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "en" in (t as Record<string, unknown>)) return (t as Record<string, string>).en;
  return String(t ?? "");
}

const inequalityKeywords = /[<>≤≥]|greater|less|compare/i;

export const verbalMiscValidator: TopicValidator = {
  generatorIds: [
    "v.clock.angle",
    "v.calendar.day",
    "v.alphabet.position",
    "v.alphabet.test",
    "v.word.formation",
    "v.dictionary.order",
    "v.missing.number",
    "v.missing.matrix",
    "v.mathops.symbol_sub",
    "v.mathops.sign_interchange",
    "v.inequality.coded",
    "v.arithmetic.ages",
    "v.arithmetic.time_work",
    "v.arithmetic.profit_loss",
    "v.arithmetic.si_ci",
    "v.arithmetic.speed_dist",
    "v.arithmetic.mixture",
    "v.arithmetic.partnership",
  ],
  validate: (q: QuestionInstance, _ctx?: GenContext): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const id = q.generatorId;
    const exp = localize(q.explanation);

    if (id.startsWith("v.clock")) {
      if (!/(clock|time|angle|hour|minute|hand)/i.test(localize(q.prompt))) {
        warnings.push("Clock question should reference time/hands/angle");
      }
    }

    if (id.startsWith("v.calendar")) {
      if (!/(day|date|month|year|calendar)/i.test(localize(q.prompt))) {
        warnings.push("Calendar question should reference day/date");
      }
    }

    if (id.startsWith("v.alphabet") || id === "v.word.formation" || id === "v.dictionary.order") {
      if (exp.length < 40) {
        warnings.push(`Alphabet/word question explanation should be ≥40 chars`);
      }
    }

    if (id.startsWith("v.arithmetic")) {
      if (exp.length < 60) {
        warnings.push(`Arithmetic question explanation should be ≥60 chars for step-by-step`);
      }
    }

    if (id === "v.inequality.coded" && !inequalityKeywords.test(localize(q.prompt))) {
      warnings.push("Inequality prompt should include comparison symbols");
    }

    const distractors = q.options.filter((o) => o.id !== q.correctOptionId);
    for (const d of distractors) {
      if (!d.misconception) {
        warnings.push(`Distractor ${d.id} missing misconception label`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  },
};
