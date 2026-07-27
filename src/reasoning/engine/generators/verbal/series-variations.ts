// ============================================================================
// Verbal series (variations) — "double / interleaved" and "difference-pattern".
// ----------------------------------------------------------------------------
// Like the other series generators, each question is built FROM a rule, so the
// next term is computed exactly (provably correct). Distractors encode the exact
// near-miss errors a solver makes: applying the wrong sub-series rule, assuming
// a constant difference, or an off-by slip.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = [
  "SSC CGL",
  "SSC CHSL",
  "SSC CPO",
  "SSC MTS",
  "RRB NTPC",
  "RRB Group D",
  "CPRI",
  "State PSC",
];

// ===========================================================================
// 1) Double / Interleaved Series
// ---------------------------------------------------------------------------
// Two INDEPENDENT sub-series are interleaved: terms at odd display positions
// (1st, 3rd, 5th, …) follow sub-series A; terms at even positions (2nd, 4th, …)
// follow sub-series B. Each sub-series uses a simple arithmetic or geometric
// rule, so the next term is the exact continuation of whichever sub-series the
// next position belongs to.
// ===========================================================================

type SubRule =
  | { kind: "arith"; a: number; d: number }
  | { kind: "geo"; a: number; r: number };

/** The m-th term (m = 0,1,2,…) of a sub-series, computed exactly. */
function subValue(rule: SubRule, m: number): number {
  return rule.kind === "arith" ? rule.a + rule.d * m : rule.a * rule.r ** m;
}

/** Apply ONE step of a sub-rule to a value (used to build wrong-rule distractors). */
function applyStep(rule: SubRule, value: number): number {
  return rule.kind === "arith" ? value + rule.d : value * rule.r;
}

/** Human-readable description of a sub-rule. */
function subRuleText(rule: SubRule): string {
  if (rule.kind === "arith") {
    return rule.d >= 0 ? `add ${rule.d} each time` : `subtract ${Math.abs(rule.d)} each time`;
  }
  return `multiply by ${rule.r} each time`;
}

/** Pick a simple arithmetic or geometric sub-rule. */
function makeSubRule(rng: GenContext["rng"]): SubRule {
  if (rng.bool()) {
    return { kind: "arith", a: rng.int(2, 12), d: rng.int(2, 9) * rng.sign() };
  }
  return { kind: "geo", a: rng.int(2, 4), r: rng.int(2, 3) };
}

interface DoubleBuild {
  count: number;
  seq: number[];
  next: number;
  nextIsA: boolean;
  m: number; // index of the next term within its own sub-series
  ruleA: SubRule;
  ruleB: SubRule;
}

function buildDoubleSeries(rng: GenContext["rng"]): DoubleBuild {
  const count = rng.int(6, 8); // 6..8 shown terms
  const ruleA = makeSubRule(rng); // odd positions (0-indexed even)
  const ruleB = makeSubRule(rng); // even positions (0-indexed odd)

  const seq: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i % 2 === 0) seq.push(subValue(ruleA, i / 2));
    else seq.push(subValue(ruleB, (i - 1) / 2));
  }

  const nextIdx = count; // 0-indexed position of the next term
  const nextIsA = nextIdx % 2 === 0;
  const m = nextIsA ? nextIdx / 2 : (nextIdx - 1) / 2;
  const next = subValue(nextIsA ? ruleA : ruleB, m);

  return { count, seq, next, nextIsA, m, ruleA, ruleB };
}

export const doubleSeriesGenerator: Generator = {
  id: "v.series.double",
  topic: "Series",
  subtopic: "Double / Interleaved Series",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { count, seq, next, nextIsA, m, ruleA, ruleB } = buildDoubleSeries(rng);

    const sameRule = nextIsA ? ruleA : ruleB;
    const otherRule = nextIsA ? ruleB : ruleA;
    const prevSame = subValue(sameRule, m - 1); // last shown term of the SAME sub-series
    const last = seq[count - 1];
    const secondLast = seq[count - 2];

    const distractors = numericDistractors(rng, next, 3, [
      {
        value: applyStep(otherRule, prevSame),
        misconception: "Applied the OTHER sub-series' rule to this position",
      },
      {
        value: last + (last - secondLast),
        misconception: "Treated the interleaved terms as one single continuous series",
      },
      {
        value: subValue(sameRule, m + 1),
        misconception: "Advanced the correct sub-series one step too far",
      },
      { value: next + 1, misconception: "Off-by-one arithmetic slip" },
      { value: next - 1, misconception: "Off-by-one arithmetic slip" },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: String(next) }, distractors);

    const subLabel = nextIsA ? "A (odd positions)" : "B (even positions)";
    const nextRuleText = subRuleText(sameRule);
    const trace: Step[] = [
      {
        text: `Split the series into two: sub-series A at the odd positions (1st, 3rd, 5th, …) and sub-series B at the even positions (2nd, 4th, …).`,
      },
      {
        text: `Sub-series A follows "${subRuleText(ruleA)}"; sub-series B follows "${subRuleText(ruleB)}".`,
      },
      {
        text: `The next term is at position ${count + 1}, which belongs to sub-series ${subLabel}. Its previous term there is ${prevSame}, and applying "${nextRuleText}" gives ${next}.`,
      },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: {
        seq,
        next,
        nextIsA,
        ruleA: subRuleText(ruleA),
        ruleB: subRuleText(ruleB),
        hasGeo: ruleA.kind === "geo" || ruleB.kind === "geo",
      },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ hasGeo: ruleA.kind === "geo" || ruleB.kind === "geo" }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ ruleA: ruleA.kind, ruleB: ruleB.kind }) ?? "",
      level: ruleA.kind === "geo" || ruleB.kind === "geo" ? "MEDIUM" : "EASY",
      estimatedTimeSec: 55,
      learningObjective:
        "Recognise two interleaved sub-series and continue the correct one based on position.",
      prompt: `In this series the terms at odd positions and even positions follow two separate rules. Find the next term at position ${count + 1} — it continues sub-series ${subLabel}: ${seq.join(", ")}, ?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The terms alternate between two independent series. Sub-series A (odd positions) follows "${subRuleText(ruleA)}" and sub-series B (even positions) follows "${subRuleText(ruleB)}". Position ${count + 1} is part of sub-series ${subLabel}, so continuing from ${prevSame} with "${nextRuleText}" gives ${next}.`,
      shortcut: `Read only every OTHER term: the 1st, 3rd, 5th … form one clean series and the 2nd, 4th, 6th … form another. Extend whichever one the next position falls in.`,
      alternativeMethod: `Write the terms in two rows — odd-position terms on top, even-position terms below — and each row becomes a simple arithmetic or geometric series.`,
      structuralHash: structuralHash({ g: this.id, seq, next, nextIsA }),
      a11yDescription: `Interleaved series question. The sequence is ${seq.join(", ")}, then a blank at position ${count + 1}. Odd and even positions follow two different rules; find the next term.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const hasGeo = Boolean((params as { hasGeo?: boolean }).hasGeo);
    return hasGeo ? 0.6 : 0.2;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `double-series:ruleA=${params.ruleA}:ruleB=${params.ruleB}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ===========================================================================
// 2) Difference-Pattern Series
// ---------------------------------------------------------------------------
// A single series whose consecutive DIFFERENCES themselves follow a pattern:
// the gaps form an arithmetic progression (2,4,6,8…), consecutive squares
// (1,4,9,16…), or a geometric progression (×2 each). Five terms are shown; the
// next term is the last term plus the NEXT difference, computed exactly.
// ===========================================================================

interface DiffBuild {
  terms: number[]; // the 5 shown terms
  next: number;
  diffs: number[]; // d1..d5 (index 0..4); shown terms use d1..d4, next uses d5
  desc: string;
  kind: "arith" | "geo" | "squares";
}

function buildDifferencePattern(rng: GenContext["rng"]): DiffBuild {
  const kind = rng.pick(["arith", "geo", "squares"] as const);
  const t0 = rng.int(1, 10);
  const diffs: number[] = [];
  let desc = "";

  if (kind === "arith") {
    const c = rng.int(2, 6);
    const e = rng.int(1, 4);
    for (let i = 0; i < 5; i++) diffs.push(c + i * e);
    desc = `the differences form an arithmetic progression starting at ${c} and increasing by ${e} each time`;
  } else if (kind === "geo") {
    const c = rng.int(1, 4);
    const r = rng.int(2, 3);
    for (let i = 0; i < 5; i++) diffs.push(c * r ** i);
    desc = `each difference is ${r} times the previous one (starting at ${c})`;
  } else {
    const s = rng.int(1, 3);
    for (let i = 0; i < 5; i++) diffs.push((s + i) ** 2);
    desc = `the differences are consecutive perfect squares starting at ${s ** 2}`;
  }

  const terms: number[] = [t0];
  for (let i = 0; i < 4; i++) terms.push(terms[i] + diffs[i]); // 5 terms, using d1..d4
  const next = terms[4] + diffs[4]; // add d5

  return { terms, next, diffs, desc, kind };
}

export const differencePatternGenerator: Generator = {
  id: "v.series.difference-pattern",
  topic: "Series",
  subtopic: "Difference-Pattern Series",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { terms, next, diffs, desc, kind } = buildDifferencePattern(rng);

    const last = terms[4];
    const d4 = diffs[3];
    const d3 = diffs[2];
    const d5 = diffs[4];
    // Linear extrapolation of the differences (correct only for the arith kind).
    const linearD5 = d4 + (d4 - d3);

    const distractors = numericDistractors(rng, next, 3, [
      {
        value: last + d4,
        misconception: "Assumed the difference stays constant (used the last gap again)",
      },
      {
        value: last + linearD5,
        misconception: "Assumed the differences grow linearly instead of the real rule",
      },
      {
        value: last + d5 * 2,
        misconception: "Doubled the next difference by mistake",
      },
      { value: next + 1, misconception: "Off-by-one arithmetic slip" },
      { value: next - 1, misconception: "Off-by-one arithmetic slip" },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: String(next) }, distractors);

    const shownDiffs = [diffs[0], diffs[1], diffs[2], diffs[3]];
    const trace: Step[] = [
      { text: `Write the differences between consecutive terms: ${shownDiffs.join(", ")}.` },
      { text: `These gaps are not constant — ${desc}. So the next difference is ${d5}.` },
      { text: `Add the next difference to the last term: ${last} + ${d5} = ${next}.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { terms, next, diffs: shownDiffs, nextDiff: d5, kind, desc },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ kind }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ kind }) ?? "",
      level: kind === "arith" ? "EASY" : "MEDIUM",
      estimatedTimeSec: 50,
      learningObjective:
        "Analyse the pattern in the differences of a series and use it to find the next term.",
      prompt: `Find the next term in the series: ${terms.join(", ")}, ?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Look at the gaps between terms: ${shownDiffs.join(", ")}. Rather than being constant, ${desc}. The next gap is therefore ${d5}, and ${last} + ${d5} = ${next}.`,
      shortcut: `Don't look at the terms — look at the DIFFERENCES between them. When the gaps themselves form a neat pattern (steady growth, squares, or doubling), extend that pattern to get the next gap.`,
      alternativeMethod: `Take a second row of differences of the differences; if that row is constant the gaps grow arithmetically, otherwise test for squares or a constant ratio.`,
      structuralHash: structuralHash({ g: this.id, terms, next, diffs: shownDiffs }),
      a11yDescription: `Difference-pattern series question. The sequence is ${terms.join(", ")}, then a blank. The differences between terms follow their own pattern; find the next term.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const kind = String((params as { kind?: string }).kind ?? "");
    if (kind === "geo") return 0.7;
    if (kind === "squares") return 0.5;
    return 0.0;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `difference-pattern:kind=${params.kind}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(doubleSeriesGenerator);
registerGenerator(differencePatternGenerator);
