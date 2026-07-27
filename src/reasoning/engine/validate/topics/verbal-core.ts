import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../../types";

function localize(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "en" in (t as Record<string, unknown>)) return (t as Record<string, string>).en;
  return String(t ?? "");
}

export const verbalCoreValidator: TopicValidator = {
  generatorIds: [
    "v.coding.symbol",
    "v.coding.substitution",
    "v.coding.matching",
    "v.coding.number",
    "v.coding.conditional",
    "v.coding.matrix",
    "v.blood.relations",
    "v.blood.coded",
    "v.blood.photo",
    "v.blood.puzzle",
    "v.direction.distance",
    "v.direction.final",
    "v.direction.shadow",
    "v.ranking.row",
    "v.ranking.interchange",
    "v.analogy.number",
    "v.analogy.letter",
    "v.analogy.mixed",
    "v.analogy.semantic",
    "v.analogy.alphabet",
    "v.classification.semantic",
    "v.classification.number",
    "v.classification.num-odd",
    "v.classification.word",
    "v.syllogism",
    "v.syllogism.three_stmt",
    "v.syllogism.either_or",
    "v.syllogism.possibility",
    "v.statement.conclusion",
  ],
  validate: (q: QuestionInstance, _ctx?: GenContext): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const id = q.generatorId;
    const exp = localize(q.explanation);

    const solutionSteps = q.solutionTrace?.length ?? 0;

    if (id.startsWith("v.blood") && solutionSteps < 3) {
      warnings.push(`Blood relation should have ≥3 solution steps, got ${solutionSteps}`);
    }

    if (id.startsWith("v.syllogism") || id === "v.statement.conclusion") {
      if (!/(All|Some|No|None|Every|Only)/i.test(localize(q.prompt))) {
        warnings.push("Syllogism/conclusion prompt should include quantifiers");
      }
      if (exp.length < 80) {
        warnings.push(`Syllogism explanation should be ≥80 chars for thorough reasoning`);
      }
    }

    if (id.startsWith("v.direction")) {
      if (!/(North|South|East|West|left|right)/i.test(localize(q.prompt))) {
        warnings.push("Direction question should specify cardinal directions");
      }
    }

    if (id.startsWith("v.coding")) {
      if (!/(code|certain language|coded as)/i.test(localize(q.prompt))) {
        warnings.push("Coding question should reference coding scheme");
      }
    }

    if (id.startsWith("v.ranking")) {
      if (!/(rank|position|tallest|shortest|older|younger)/i.test(localize(q.prompt))) {
        warnings.push("Ranking question should reference position/order");
      }
    }

    if (id.startsWith("v.analogy") || id.startsWith("v.classification")) {
      const distractors = q.options.filter((o) => o.id !== q.correctOptionId);
      for (const d of distractors) {
        if (!d.misconception) {
          warnings.push("Analogy/classification distractor missing misconception label");
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  },
};
