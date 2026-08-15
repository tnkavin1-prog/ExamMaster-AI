import { describe, it, expect } from "vitest";
import { Rng } from "@/reasoning/engine/rng";
import {
  CPRI_GA_DICTIONARIES,
  ministryCluster,
  stateCluster,
  classifyTopic,
} from "./dictionaries";
import { swapUnit, flipPolarity, hasDoubleNegative, formatNumber, isAbsoluteDistortion } from "./distractors";
import { validate } from "./validate";
import { normalize } from "./normalize";
import { detectArchetype } from "./archetypes";
import type { CpriGaQuestion } from "./types";

function ctx(sentence: string, siblings: string[] = [sentence], trapHint?: string) {
  return { sentence, siblings, rng: new Rng(42), trapHint };
}

function buildQ(over: Partial<CpriGaQuestion>): CpriGaQuestion {
  return {
    id: 0,
    archetype: "METRIC_TARGET",
    topic: "Energy Schemes & Policies",
    difficulty: "CPRI_Standard",
    question: "What is the target?",
    options: { A: "500 GW", B: "250 GW", C: "750 GW", D: "1000 MW" },
    correctAnswer: "A",
    sourceSentence: "The mission aims to achieve 500 GW by 2030.",
    explanation: "The mission targets 500 GW by 2030.",
    ...over,
  };
}

describe("dictionaries", () => {
  it("ministryCluster resolves known ministries", () => {
    expect(ministryCluster("Ministry of Power")).toContain("Ministry of Power");
    expect(ministryCluster("NITI Aayog")).toContain("NITI Aayog");
    expect(ministryCluster("Unknown Ministry")).toBeUndefined();
  });

  it("stateCluster resolves known states", () => {
    expect(stateCluster("Gujarat")).toContain("Gujarat");
    expect(stateCluster("Assam")).toContain("Assam");
    expect(stateCluster("Nowhere")).toBeUndefined();
  });

  it("classifyTopic picks scheme/standard/geo/power topics", () => {
    expect(classifyTopic("Under the PM-KUSUM scheme…", "General Economy & Polity")).toBe(
      "Energy Schemes & Policies",
    );
    expect(classifyTopic("IS 9000 mandates…", "General Economy & Polity")).toBe(
      "Engineering Standards & Grid Codes",
    );
    expect(classifyTopic("The Solar Park is located in Gujarat.", "General Economy & Polity")).toBe(
      "Indian Geography & Energy Assets",
    );
    expect(classifyTopic("The grid frequency fell.", "General Economy & Polity")).toBe(
      "Power Sector & Grid Governance",
    );
    expect(classifyTopic("A generic sentence.", "General Economy & Polity")).toBe(
      "General Economy & Polity",
    );
  });
});

describe("distractors", () => {
  it("swapUnit maps GW<->MW and returns null for unknown", () => {
    expect(swapUnit("GW")).toBe("MW");
    expect(swapUnit("MW")).toBe("GW");
    expect(swapUnit("furlong")).toBeNull();
  });

  it("flipPolarity inverts a known polar pair", () => {
    expect(flipPolarity("Standards are mandatory for all generators.")).toBe(
      "Standards are purely voluntary for all generators.",
    );
    expect(flipPolarity("No polar phrase here.")).toBeNull();
  });

  it("hasDoubleNegative detects stacked negations", () => {
    expect(hasDoubleNegative("not mandatory but not prohibited either")).toBe(true);
    expect(hasDoubleNegative("mandatory for all")).toBe(false);
  });

  it("formatNumber strips trailing .0", () => {
    expect(formatNumber(5)).toBe("5");
    expect(formatNumber(5.5)).toBe("5.5");
  });

  it("isAbsoluteDistortion only trusts unambiguous absolutes", () => {
    expect(isAbsoluteDistortion("farmers are fully funded by State Governments")).toBe(true);
    expect(isAbsoluteDistortion("purely voluntary for all generators")).toBe(true);
    // Soft corrections and true statements must NOT pass as distortions.
    expect(isAbsoluteDistortion("The BEST conductor is silver, not copper")).toBe(false);
    expect(isAbsoluteDistortion("forces never cancel each other")).toBe(false);
  });
});

describe("validate", () => {
  it("accepts a structurally sound question", () => {
    expect(validate(buildQ({}))).toBe(true);
  });

  it("rejects missing/duplicate options", () => {
    expect(validate(buildQ({ options: { A: "x", B: "x", C: "y", D: "z" } }))).toBe(false);
    expect(validate(buildQ({ options: { A: "", B: "b", C: "c", D: "d" } }))).toBe(false);
  });

  it("rejects a too-thin explanation", () => {
    expect(validate(buildQ({ explanation: "short" }))).toBe(false);
  });
});

describe("normalize", () => {
  it("shuffles deterministically for a given seed", () => {
    const a = normalize(buildQ({}), new Rng(7));
    const b = normalize(buildQ({}), new Rng(7));
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(a).toEqual(b);
    // Correct answer letter tracks the correct text.
    expect(a!.options[a!.correctAnswer]).toBe("500 GW");
  });

  it("exempts name-based and statement archetypes from the symmetry gate", () => {
    const q = buildQ({
      archetype: "MULTI_STATEMENT_SCHEME",
      options: { A: "1 only", B: "2 only", C: "Both 1 and 2", D: "Neither 1 nor 2" },
    });
    expect(normalize(q, new Rng(1))).not.toBeNull();
    const ministry = buildQ({
      archetype: "MINISTRY_GOVERNANCE",
      options: {
        A: "Ministry of Power",
        B: "Ministry of Petroleum and Natural Gas",
        C: "Ministry of Coal",
        D: "Ministry of New and Renewable Energy",
      },
    });
    expect(normalize(ministry, new Rng(2))).not.toBeNull();
  });

  it("applies the symmetry gate to METRIC_TARGET only", () => {
    const q = buildQ({
      archetype: "METRIC_TARGET",
      options: { A: "500 GW", B: "500 MW", C: "250 GW", D: "A wildly longer option text here" },
    });
    expect(normalize(q, new Rng(2))).toBeNull();
  });
});

describe("archetype dispatch", () => {
  it("A1 ministry governance", () => {
    const q = detectArchetype(
      ctx("The Central Electricity Regulatory Commission operates under the administrative control of the Ministry of Power."),
    );
    expect(q?.archetype).toBe("MINISTRY_GOVERNANCE");
    expect(q?.correctAnswer).toBe("A");
    expect(q?.options.A).toBe("Ministry of Power");
  });

  it("A2 metric target with year", () => {
    const q = detectArchetype(ctx("India aims to achieve 500 GW of renewable capacity by 2030."));
    expect(q?.archetype).toBe("METRIC_TARGET");
    expect(q?.options.A).toBe("500 GW by 2030");
    expect(q?.options.B).not.toBe(q?.options.A);
  });

  it("A3 multi-statement scheme", () => {
    const q = detectArchetype(
      ctx(
        "Under the PM-KUSUM scheme, farmers can install solar pumps funded by the Central Government.",
        ["Under the PM-KUSUM scheme, farmers can install solar pumps funded by the Central Government."],
        "Under the PM-KUSUM scheme, farmers are fully funded by State Governments.",
      ),
    );
    expect(q?.archetype).toBe("MULTI_STATEMENT_SCHEME");
    expect(q?.correctAnswer).toBe("A");
  });

  it("A4 geographic asset", () => {
    const q = detectArchetype(ctx("The Rewa Solar Park is located in Madhya Pradesh."));
    expect(q?.archetype).toBe("GEOGRAPHIC_ASSET");
    expect(q?.options.A).toBe("Madhya Pradesh");
  });

  it("A5 negative constraint", () => {
    const siblings = [
      "The standard is mandatory for all thermal generators.",
      "The standard requires annual testing of protection relays.",
      "The standard applies to all grid-connected inverters.",
    ];
    const q = detectArchetype(
      ctx("The metering standard is mandatory for all generators.", siblings, "The metering standard is purely voluntary for all generators."),
    );
    expect(q?.archetype).toBe("NEGATIVE_CONSTRAINT");
    expect(q?.options.A).toContain("voluntary");
  });

  it("A5 prefers a guaranteed polarity flip over a soft trapHint", () => {
    const siblings = [
      "The standard is mandatory for all thermal generators.",
      "The standard requires annual testing of protection relays.",
      "The standard applies to all grid-connected inverters.",
    ];
    // Soft trapHint (true correction) must be IGNORED; the polarity flip is used.
    const q = detectArchetype(
      ctx(
        "The metering standard is mandatory for all generators.",
        siblings,
        "The BEST conductor is silver, not copper",
      ),
    );
    expect(q?.archetype).toBe("NEGATIVE_CONSTRAINT");
    expect(q?.options.A).toContain("purely voluntary");
    // Subject extraction must produce a clean phrase, not the whole sentence.
    expect(q?.question).toContain("regarding The metering standard");
  });

  it("A3 uses absolute-distortion trapHint when no polar pair exists", () => {
    const q = detectArchetype(
      ctx(
        "Under the PM-KUSUM scheme, farmers can install solar pumps funded by the Central Government.",
        ["Under the PM-KUSUM scheme, farmers can install solar pumps funded by the Central Government."],
        "Under the PM-KUSUM scheme, farmers are fully funded by State Governments.",
      ),
    );
    expect(q?.archetype).toBe("MULTI_STATEMENT_SCHEME");
    expect(q?.options.A).toBe("1 only");
  });

  it("A3 rejects a soft (true) trapHint when no polar pair exists", () => {
    const q = detectArchetype(
      ctx(
        "Under the Make in India scheme, key policies were launched from 2014.",
        ["Under the Make in India scheme, key policies were launched from 2014."],
        "Make in India was launched in 2014, not 2015.",
      ),
    );
    // Soft correction trapHint -> no distortion available -> question dropped.
    expect(q).toBeNull();
  });

  it("returns null for unsupported prose", () => {
    expect(detectArchetype(ctx("A completely unsupported arbitrary sentence with no pattern."))).toBeNull();
  });
});