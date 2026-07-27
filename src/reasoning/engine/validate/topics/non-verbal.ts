import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../../types";

export const nonVerbalValidator: TopicValidator = {
  generatorIds: [
    "nv.mirror.letter",
    "nv.mirror.figure",
    "nv.mirror.clock",
    "nv.water.letter",
    "nv.paper.fold",
    "nv.paper.cutting",
    "nv.count.triangles",
    "nv.count.squares",
    "nv.count.rectangles",
    "nv.count.complex",
    "nv.embedded",
    "nv.completion.pattern",
    "nv.figural.classification",
    "nv.cube.painted",
    "nv.cube.net",
    "nv.dice.opposite",
    "nv.venn",
    "nv.matrix.3x3",
    "nv.matrix.2x2",
    "nv.figural.series",
    "nv.figural.analogy",
    "nv.dot.situation",
  ],
  validate: (q: QuestionInstance, _ctx?: GenContext): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const id = q.generatorId;

    const optionsWithScenes = q.options.filter((o) => o.scene);
    if (optionsWithScenes.length < 4) {
      warnings.push(`Non-verbal question should have 4 scene-based options, got ${optionsWithScenes.length}`);
    }

    if (id.startsWith("nv.mirror") || id.startsWith("nv.water")) {
      if (!q.stem) {
        warnings.push("Mirror/water question should have a stem figure");
      }
    }

    if (id.startsWith("nv.count")) {
      const correctOption = q.options.find((o) => o.id === q.correctOptionId);
      if (correctOption && !correctOption.scene) {
        const text = correctOption.text;
        const textNum = text != null ? Number(String(text)) : NaN;
        if (isNaN(textNum) || textNum <= 0) {
          warnings.push("Counting question correct option should be a positive number");
        }
      }
    }

    if (id === "nv.embedded") {
      if (!q.stem) {
        warnings.push("Embedded figure question should have a stem figure");
      }
    }

    if (id === "nv.venn") {
      if (q.params && typeof q.params === "object" && !("groups" in q.params)) {
        warnings.push("Venn question params should include groups");
      }
    }

    const exp = q.explanation;
    const expLen = typeof exp === "string" ? exp.length : (exp as { en?: string })?.en?.length ?? 0;
    if (expLen < 50) {
      warnings.push(`NV explanation only ${expLen} chars — should describe visual reasoning`);
    }

    return { valid: errors.length === 0, errors, warnings };
  },
};
