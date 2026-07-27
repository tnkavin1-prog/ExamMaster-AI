import { describe, it, expect } from "vitest";
import "../generators/index";
import { generateQuestion } from "../generate";
import { validateInstance } from "./invariants";
import { runTopicValidators } from "./topic-validators";
import { sscAuthenticityValidator } from "./topics/ssc-authenticity";
import { distractorQualityValidator } from "./topics/distractor-quality";
import { allGenerators } from "../registry";

// Known-to-exist generators (verified against registry)
const KNOWN_GENERATORS = allGenerators().map((g) => g.id);

describe("Universal validators", () => {
  it("generators with logicSignature pass universal validation", async () => {
    const errors: string[] = [];
    const withSignature = KNOWN_GENERATORS.filter((gid) => {
      const gen = allGenerators().find((g) => g.id === gid);
      return gen && (gen as unknown as Record<string, unknown>).logicSignature;
    });

    for (const gid of withSignature.slice(0, 10)) {
      try {
        const q = await generateQuestion(gid, 42);
        const issues = validateInstance(q);
        if (issues.length > 0) {
          errors.push(`${gid}: ${issues.map((i) => i.code).join(", ")}`);
        }
      } catch (e) {
        errors.push(`${gid}: generation threw ${(e as Error).message}`);
      }
    }
    expect(errors).toEqual([]);
  }, 30000);

  it("generation completes without throwing for sample generators", async () => {
    const sample = KNOWN_GENERATORS.filter(
      (g) => !g.startsWith("nv") || g === "nv.mirror.letter" || g === "nv.count.squares",
    ).slice(0, 10);
    const results: string[] = [];
    for (const gid of sample) {
      try {
        const q = await generateQuestion(gid, 42, { topicValidation: false });
        results.push(`${gid}: OK (hash=${q.structuralHash})`);
      } catch (e) {
        results.push(`${gid}: FAIL (${(e as Error).message})`);
      }
    }
    expect(results.filter((r) => r.includes("FAIL"))).toEqual([]);
    console.log(results.join("\n"));
  }, 30000);
});

describe("Topic validators", () => {
  it("runTopicValidators does not crash on any known generator", async () => {
    const crashed: string[] = [];
    for (const gid of KNOWN_GENERATORS.slice(0, 20)) {
      try {
        const q = await generateQuestion(gid, 42, { topicValidation: false });
        runTopicValidators(q);
      } catch {
        crashed.push(gid);
      }
    }
    expect(crashed).toEqual([]);
  }, 30000);
});

describe("SSC Authenticity validator", () => {
  it("warns on forbidden phrases", () => {
    const mockQ = {
      generatorId: "v.series.number",
      seed: 42,
      params: {},
      topic: "Series",
      subtopic: "Number",
      examTags: ["SSC"],
      difficulty: 0,
      level: "MEDIUM" as const,
      estimatedTimeSec: 30,
      learningObjective: "Test",
      prompt: "The answer is 42. As we can see, it is clear that this is correct.",
      explanation: "Obviously, the correct option is B.",
      options: [
        { id: "A", text: "10" },
        { id: "B", text: "42", misconception: "correct" },
        { id: "C", text: "20", misconception: "half" },
        { id: "D", text: "30", misconception: "off-by" },
      ],
      correctOptionId: "B",
      solutionTrace: [],
      structuralHash: "abc12345",
      a11yDescription: "Test description",
      logicSignature: "test:42",
      diversityAttempt: 0,
    };
    const result = sscAuthenticityValidator.validate(mockQ);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings.some((w) => w.includes("forbidden"))).toBe(true);
  });
});

describe("Distractor quality", () => {
  it("missing misconception labels are flagged as errors", () => {
    const mockQ = {
      generatorId: "v.series.number",
      seed: 42,
      params: {},
      topic: "Series",
      subtopic: "Number",
      examTags: ["SSC"],
      difficulty: 0,
      level: "MEDIUM" as const,
      estimatedTimeSec: 30,
      learningObjective: "Test",
      prompt: "Test",
      explanation: "",
      options: [
        { id: "A", text: "10" },
        { id: "B", text: "42", misconception: "correct" },
        { id: "C", text: "20" },
        { id: "D", text: "30" },
      ],
      correctOptionId: "B",
      solutionTrace: [],
      structuralHash: "abc12345",
      a11yDescription: "Test",
      logicSignature: "test:42",
      diversityAttempt: 0,
    };
    const result = distractorQualityValidator.validate(mockQ);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });

  it("all distractors labeled passes", () => {
    const mockQ = {
      generatorId: "v.series.number",
      seed: 42,
      params: {},
      topic: "Series",
      subtopic: "Number",
      examTags: ["SSC"],
      difficulty: 0,
      level: "MEDIUM" as const,
      estimatedTimeSec: 30,
      learningObjective: "Test",
      prompt: "Test",
      explanation: "",
      options: [
        { id: "A", text: "10", misconception: "applied wrong difference" },
        { id: "B", text: "42", misconception: "correct" },
        { id: "C", text: "20", misconception: "used geometric instead of arithmetic" },
        { id: "D", text: "30", misconception: "off-by-one error" },
      ],
      correctOptionId: "B",
      solutionTrace: [],
      structuralHash: "abc12345",
      a11yDescription: "Test",
      logicSignature: "test:42",
      diversityAttempt: 0,
    };
    const result = distractorQualityValidator.validate(mockQ);
    expect(result.valid).toBe(true);
  });
});
