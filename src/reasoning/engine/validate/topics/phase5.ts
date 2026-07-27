import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../../types";

function localize(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "en" in (t as Record<string, unknown>)) return (t as Record<string, string>).en;
  return String(t ?? "");
}

export const phase5Validator: TopicValidator = {
  generatorIds: [
    "v.seating.linear_same",
    "v.seating.linear_mixed",
    "v.seating.double_facing",
    "v.seating.double_same",
    "v.seating.circular_center",
    "v.seating.circular_outward",
    "v.seating.circular_mixed",
    "v.puzzle.floor_simple",
    "v.puzzle.floor_flats",
    "v.scheduling.timeline",
    "v.io.single_shift",
    "v.io.double_shift",
    "v.ds.two_stmt",
    "v.decision.eligibility",
    "v.decision.course_action",
  ],
  validate: (q: QuestionInstance, _ctx?: GenContext): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const id = q.generatorId;

    if (id.startsWith("v.seating")) {
      const prompt = localize(q.prompt);
      if (!/(seat|sit|arranged|row|around|circle|facing)/i.test(prompt)) {
        warnings.push("Seating prompt should reference arrangement/position");
      }
      if ((q.solutionTrace?.length ?? 0) < 4) {
        warnings.push(`Seating should have ≥4 solution steps for constraint-based reasoning`);
      }
    }

    if (id.startsWith("v.puzzle.floor")) {
      const prompt = localize(q.prompt);
      if (!/(floor|flat|live|apartment|storey)/i.test(prompt)) {
        warnings.push("Floor puzzle prompt should reference floors");
      }
    }

    if (id === "v.scheduling.timeline") {
      const prompt = localize(q.prompt);
      if (!/(schedule|day|time|slot|appointment)/i.test(prompt)) {
        warnings.push("Scheduling prompt should reference days/time slots");
      }
    }

    if (id.startsWith("v.io")) {
      const prompt = localize(q.prompt);
      if (!/(step|input|output|arrangement|rearrange)/i.test(prompt)) {
        warnings.push("IO prompt should reference steps/arrangement");
      }
      if ((q.solutionTrace?.length ?? 0) < 3) {
        warnings.push(`IO question should have ≥3 solution steps`);
      }
    }

    if (id.startsWith("v.decision")) {
      const prompt = localize(q.prompt);
      if (!/(eligibility|course of action|should|recommend|follow)/i.test(prompt)) {
        warnings.push("Decision prompt should reference eligibility/course of action");
      }
    }

    if (id === "v.ds.two_stmt") {
      const prompt = localize(q.prompt);
      if (!/(statement|sufficient|data)/i.test(prompt)) {
        warnings.push("Data sufficiency prompt should reference statements");
      }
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
