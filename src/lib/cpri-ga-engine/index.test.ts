import { describe, it, expect } from "vitest";
import { generateCpriGa } from "./index";
import { kpToProse } from "./kpToProse";
import { mapToDbCpriQuestion } from "./mapToDb";

describe("generateCpriGa pipeline", () => {
  it("is deterministic for the same seed", () => {
    const text = "India aims to achieve 500 GW of renewable capacity by 2030.";
    const a = generateCpriGa(text, { seed: 42 });
    const b = generateCpriGa(text, { seed: 42 });
    expect(a).toEqual(b);
  });

  it("generates at least one question from a supported passage", () => {
    const text =
      "India aims to achieve 500 GW of renewable capacity by 2030. " +
      "The Rewa Solar Park is located in Madhya Pradesh.";
    const out = generateCpriGa(text, { seed: 1 });
    expect(out.totalGenerated).toBeGreaterThanOrEqual(1);
    for (const q of out.questions) {
      expect(new Set(Object.values(q.options)).size).toBe(4);
      expect(q.options[q.correctAnswer]).toBeTruthy();
      expect(q.explanation.length).toBeGreaterThanOrEqual(20);
    }
  });

  it("respects maxPerInput", () => {
    const text =
      "India aims to achieve 500 GW by 2030. " +
      "The Rewa Solar Park is located in Madhya Pradesh. " +
      "The metering standard is mandatory for all generators.";
    const out = generateCpriGa(text, { seed: 1, maxPerInput: 2 });
    expect(out.totalGenerated).toBeLessThanOrEqual(2);
  });

  it("breaks down by archetype", () => {
    const text =
      "India aims to achieve 500 GW by 2030. " +
      "The Rewa Solar Park is located in Madhya Pradesh.";
    const out = generateCpriGa(text, { seed: 1 });
    expect(out.totalGenerated).toBe(out.questions.length);
    expect(Object.values(out.archetypeBreakdown).reduce((a, b) => a + b, 0)).toBe(
      out.totalGenerated,
    );
  });

  it("accepts a KnowledgePoint (KpLike)", () => {
    const out = generateCpriGa(
      {
        title: "Renewable capacity target",
        coreFact:
          "India aims to achieve 500 GW of renewable capacity by 2030.",
        relatedFacts: ["It is administered by the Ministry of New and Renewable Energy."],
        examTrap: "India aims to achieve only 250 GW of renewable capacity.",
      },
      { seed: 3 },
    );
    expect(out.totalGenerated).toBeGreaterThanOrEqual(1);
  });
});

describe("kpToProse", () => {
  it("flattens coreFact + relatedFacts + explanation", () => {
    const { prose } = kpToProse({
      title: "T",
      coreFact: "Fact one",
      relatedFacts: ["Fact two", "Fact three"],
      explanation: "Explanation",
    });
    expect(prose).toContain("Fact one");
    expect(prose).toContain("Fact two");
    expect(prose).toContain("Explanation");
  });

  it("propagates examTrap as trapHint, separate from prose", () => {
    const { prose, trapHint } = kpToProse({
      title: "T",
      coreFact: "The standard is mandatory for all generators.",
      examTrap: "The standard is purely voluntary for all generators.",
    });
    expect(trapHint).toContain("voluntary");
    expect(prose).not.toContain("voluntary");
  });

  it("handles missing optional fields", () => {
    const { prose, trapHint } = kpToProse({ title: "T", coreFact: "Only a fact" });
    expect(prose).toBe("Only a fact");
    expect(trapHint).toBeUndefined();
  });
});

describe("mapToDbCpriQuestion", () => {
  it("maps options/correctAnswer to array + index, letters A=0..D=3", () => {
    const q = generateCpriGa(
      "India aims to achieve 500 GW of renewable capacity by 2030.",
      { seed: 1 },
    ).questions[0];
    const db = mapToDbCpriQuestion(q, "kp-123");
    expect(db.knowledgePointId).toBe("kp-123");
    expect(db.options).toHaveLength(4);
    expect(db.options[db.correctOptionIndex]).toBe(q.options[q.correctAnswer]);
    expect(db.questionType).toBe("MCQ");
    expect(db.difficulty).toBe("MEDIUM");
    expect(db.sourceType).toBe("ORIGINAL");
    expect(db.verificationStatus).toBe("VERIFIED");
    const ref = JSON.parse(db.sourceReference);
    expect(ref.engine).toBe("cpri-ga-rule-based-v1");
    expect(ref.archetype).toBe(q.archetype);
    expect(ref.sourceSentence).toBe(q.sourceSentence);
  });

  it("maps MULTI_STATEMENT_SCHEME to STATEMENT_BASED", () => {
    const q = generateCpriGa(
      {
        title: "KUSUM",
        coreFact: "Under the PM-KUSUM scheme, farmers can install solar pumps funded by the Central Government.",
        examTrap: "Under the PM-KUSUM scheme, farmers are fully funded by State Governments.",
      },
      { seed: 1 },
    ).questions[0];
    expect(q.archetype).toBe("MULTI_STATEMENT_SCHEME");
    expect(mapToDbCpriQuestion(q, "kp").questionType).toBe("STATEMENT_BASED");
  });
});