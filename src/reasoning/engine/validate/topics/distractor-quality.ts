import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../../types";

function localize(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "en" in (t as Record<string, unknown>)) return (t as Record<string, string>).en;
  return String(t ?? "");
}

export const distractorQualityValidator: TopicValidator = {
  generatorIds: ["*"],
  validate: (q: QuestionInstance, _ctx?: GenContext): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    const distractors = q.options.filter((o) => o.id !== q.correctOptionId);

    for (const d of distractors) {
      if (!d.misconception) {
        errors.push(`Distractor "${d.id}" missing misconception label`);
      } else if (d.misconception.length < 10) {
        warnings.push(`Distractor "${d.id}" misconception label too short: "${d.misconception}"`);
      }
    }

    const uniqueMisc = new Set(distractors.map((d) => d.misconception?.toLowerCase()));
    if (uniqueMisc.size !== distractors.length && distractors.length > 0) {
      warnings.push("Duplicate misconception labels across distractors");
    }

    const hasTextContent = q.options.some((o) => o.text != null);
    if (hasTextContent) {
      const allTextSame = distractors.every((d) => {
        const t = d.text != null ? String(d.text).toLowerCase().trim() : "";
        const correct = q.options.find((o) => o.id === q.correctOptionId);
        const ct = correct?.text != null ? String(correct.text).toLowerCase().trim() : "";
        return t === ct;
      });
      if (allTextSame && distractors.length > 0) {
        errors.push("All distractors have same text as correct answer");
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  },
};
