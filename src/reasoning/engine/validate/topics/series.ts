import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../../types";

function localize(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "en" in (t as Record<string, unknown>)) return (t as Record<string, string>).en;
  return String(t ?? "");
}

export const seriesValidator: TopicValidator = {
  generatorIds: [
    "v.series.number",
    "v.series.letter",
    "v.series.alphanumeric",
    "v.series.double",
    "v.series.difference_pattern",
    "v.series.prime",
    "v.series.fibonacci",
    "v.series.wrong_term",
    "v.series.odd_one_out",
  ],
  validate: (q: QuestionInstance, _ctx?: GenContext): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const params = q.params as Record<string, unknown>;
    const terms = params.terms as number[] | string[] | undefined;
    const rule = params.rule as string | undefined;

    if (!terms || terms.length < 3) {
      errors.push(`Series must have at least 3 terms, got ${terms?.length ?? 0}`);
    }

    if (!rule) {
      errors.push("Series missing rule description");
    }

    const prompt = localize(q.prompt);
    if (!/(\?|missing|next|wrong|odd)/i.test(prompt)) {
      warnings.push("Series prompt should indicate what to find (next/wrong/odd term)");
    }

    const exp = localize(q.explanation);
    if (exp.length < 60) {
      warnings.push(`Series explanation only ${exp.length} chars — should show step-by-step reasoning`);
    }

    return { valid: errors.length === 0, errors, warnings };
  },
};
