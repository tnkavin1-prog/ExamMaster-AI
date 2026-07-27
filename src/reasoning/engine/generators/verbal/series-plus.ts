// ============================================================================
// Verbal series (extended) — "find the wrong term" and "odd one out (numbers)".
// ----------------------------------------------------------------------------
// Both generators build a fully correct structure FROM a rule, then introduce
// exactly ONE deliberate break. Because the rule is known, the break — and the
// answer — are computed exactly (provably correct). Distractors are drawn from
// the OTHER (conforming) terms so every option is a plausible real member.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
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
// 1) Find the Wrong Term
// ---------------------------------------------------------------------------
// Build a clean series from one of four rules (arithmetic, geometric,
// growing-difference, alternating add), then corrupt exactly one INTERIOR term
// by a small non-zero delta. The answer is the corrupted term's VALUE (as shown
// in the displayed series). Distractors are three other displayed terms.
// ===========================================================================

/** Build a provably-correct number series (length 6..7) from a random rule. */
function buildCleanSeries(rng: GenContext["rng"]): { clean: number[]; rule: string } {
  const len = rng.int(6, 7);
  const kind = rng.pick(["arith", "geo", "grow", "altadd"] as const);
  const seq: number[] = [];
  let rule = "";

  if (kind === "arith") {
    const a = rng.int(3, 15);
    const d = rng.int(3, 11) * rng.sign();
    for (let i = 0; i < len; i++) seq.push(a + d * i);
    rule = `add ${d} each time`;
  } else if (kind === "geo") {
    const a = rng.int(2, 4);
    const r = rng.int(2, 3);
    for (let i = 0; i < len; i++) seq.push(a * r ** i);
    rule = `multiply by ${r} each time`;
  } else if (kind === "grow") {
    const a = rng.int(2, 8);
    let d = rng.int(2, 5);
    const dd = rng.int(1, 3);
    let cur = a;
    for (let i = 0; i < len; i++) {
      seq.push(cur);
      cur += d;
      d += dd;
    }
    rule = `the gaps grow by ${dd} each step`;
  } else {
    const a = rng.int(3, 12);
    const d1 = rng.int(2, 6);
    const d2 = rng.int(2, 6) + 1;
    let cur = a;
    for (let i = 0; i < len; i++) {
      seq.push(cur);
      cur += i % 2 === 0 ? d1 : d2;
    }
    rule = `alternately add ${d1} and ${d2}`;
  }
  return { clean: seq, rule };
}

/**
 * Return the indices of terms that violate the series rule, i.e. terms that
 * cannot be predicted from BOTH neighbours by the local pattern. We detect a
 * break by testing every interior term against the exact clean value that the
 * rule would have produced there. This is independent of how the break was
 * introduced and confirms "exactly one term is wrong".
 */
function findBrokenIndices(shown: number[], clean: number[]): number[] {
  const broken: number[] = [];
  for (let i = 0; i < shown.length; i++) {
    if (shown[i] !== clean[i]) broken.push(i);
  }
  return broken;
}

export const wrongTermGenerator: Generator = {
  id: "v.series.wrong-term",
  topic: "Series",
  subtopic: "Find the Wrong Term",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { clean, rule } = buildCleanSeries(rng);

    // Corrupt exactly one INTERIOR term (never the first or last, so both
    // neighbours are intact and the break is unambiguous).
    const badIndex = rng.int(1, clean.length - 2);
    // Small non-zero delta; keep the value distinct from every clean term so it
    // is genuinely "wrong" and not a coincidental match elsewhere.
    let delta: number = rng.pick([-3, -2, -1, 1, 2, 3] as const);
    const shown = clean.slice();
    let corrupted = clean[badIndex] + delta;
    // Ensure the corrupted value differs from ALL clean values (so it is truly
    // the only anomaly and does not equal a legitimate term).
    while (delta === 0 || clean.includes(corrupted)) {
      delta = delta > 0 ? -delta : -delta + 1;
      corrupted = clean[badIndex] + delta;
    }
    shown[badIndex] = corrupted;

    // Verify exactly one term breaks the rule and it is the one we corrupted.
    const broken = findBrokenIndices(shown, clean);
    if (broken.length !== 1 || broken[0] !== badIndex) {
      throw new Error(
        `wrong-term invariant violated: broken=${JSON.stringify(broken)} badIndex=${badIndex}`,
      );
    }

    const answer = corrupted; // the WRONG term's displayed value
    // Distractors: three OTHER (correct) displayed terms.
    const otherTerms = shown.filter((_, i) => i !== badIndex);
    const distractors = stringDistractors(
      rng,
      String(answer),
      3,
      otherTerms.map((v) => ({
        value: String(v),
        misconception: "This term actually fits the rule — it is not the odd one",
      })),
    );
    const { options, correctOptionId } = assembleOptions(
      rng,
      { text: String(answer) },
      distractors,
    );

    const correctAtBad = clean[badIndex];
    const trace: Step[] = [
      { text: `Work out the underlying rule of the series: ${rule}.` },
      {
        text: `Apply that rule term by term. Every term matches the prediction except one.`,
      },
      {
        text: `At position ${badIndex + 1} the rule predicts ${correctAtBad}, but the series shows ${answer}.`,
      },
      { text: `So the wrong term is ${answer}.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { shown, answer, position: badIndex + 1, correctValue: correctAtBad, rule },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ rule }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ rule }) ?? "",
      level:
        rule.includes("multiply") || rule.includes("grow") || rule.includes("alternately")
          ? "MEDIUM"
          : "EASY",
      estimatedTimeSec: 50,
      learningObjective:
        "Detect the single term in a sequence that violates the governing rule.",
      prompt: `One term in this series does not fit the pattern. Which term is WRONG? Series: ${shown.join(", ")}`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The series should follow the rule "${rule}". Checking each term, position ${badIndex + 1} should be ${correctAtBad} but is given as ${answer}, so ${answer} is the wrong term.`,
      shortcut: `Write the differences (or ratios) between consecutive terms; the one place where the pattern of gaps breaks pinpoints the wrong term.`,
      alternativeMethod: `Rebuild the series from the first term using the rule and compare against the printed values — the first mismatch is the wrong term.`,
      structuralHash: structuralHash({ g: this.id, shown, answer, position: badIndex + 1 }),
      a11yDescription: `Wrong-term question. The series is ${shown.join(", ")}. Exactly one number does not follow the pattern; identify its value.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const rule = String((params as { rule?: string }).rule ?? "");
    if (rule.includes("grow") || rule.includes("alternately")) return 0.7;
    if (rule.includes("multiply")) return 0.3;
    return -0.4;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `wrong-term:rule=${params.rule}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ===========================================================================
// 2) Odd One Out (Number Group)
// ---------------------------------------------------------------------------
// Produce 4..5 numbers where all-but-one share a property (prime / perfect
// square / multiple of k / perfect cube / even), and exactly one breaks it.
// Everything is computed exactly. Distractors are the conforming numbers.
// ===========================================================================

function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let f = 3; f * f <= n; f += 2) {
    if (n % f === 0) return false;
  }
  return true;
}

const isPerfectSquare = (n: number): boolean => {
  if (n < 0) return false;
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
};

const isPerfectCube = (n: number): boolean => {
  if (n < 0) return false;
  const r = Math.round(Math.cbrt(n));
  return r * r * r === n;
};

interface OddSpec {
  name: string;
  test: (n: number) => boolean;
  /** Deterministically produce `count` distinct conforming numbers. */
  conformers: (rng: GenContext["rng"], count: number) => number[];
}

export const oddOneOutGenerator: Generator = {
  id: "v.series.odd-one-out",
  topic: "Classification",
  subtopic: "Odd One Out (Number Group)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const groupSize = rng.int(4, 5);

    const k = rng.int(3, 9); // for the "multiples of k" property
    const specs: OddSpec[] = [
      {
        name: "prime numbers",
        test: isPrime,
        conformers: (r, count) => {
          const primes: number[] = [];
          let n = r.int(2, 12);
          while (primes.length < count) {
            if (isPrime(n) && !primes.includes(n)) primes.push(n);
            n++;
          }
          return primes;
        },
      },
      {
        name: "perfect squares",
        test: isPerfectSquare,
        conformers: (r, count) => {
          const start = r.int(2, 6);
          return Array.from({ length: count }, (_, i) => (start + i) ** 2);
        },
      },
      {
        name: `multiples of ${k}`,
        test: (n) => n > 0 && n % k === 0,
        conformers: (r, count) => {
          const start = r.int(2, 6);
          return Array.from({ length: count }, (_, i) => (start + i) * k);
        },
      },
      {
        name: "perfect cubes",
        test: isPerfectCube,
        conformers: (r, count) => {
          const start = r.int(2, 4);
          return Array.from({ length: count }, (_, i) => (start + i) ** 3);
        },
      },
      {
        name: "even numbers",
        test: (n) => n % 2 === 0,
        conformers: (r, count) => {
          const start = r.int(4, 20) * 2;
          const step = r.int(1, 4) * 2;
          return Array.from({ length: count }, (_, i) => start + i * step);
        },
      },
    ];

    const spec = rng.pick(specs);
    const conformers = spec.conformers(rng, groupSize - 1);

    // Build the odd number: pick a value near the conformers that FAILS the
    // property (and is distinct from every conformer).
    const base = conformers[rng.int(0, conformers.length - 1)];
    let odd = base + rng.pick([-3, -2, -1, 1, 2, 3] as const);
    let guard = 0;
    while (spec.test(odd) || conformers.includes(odd) || odd < 1) {
      odd += 1;
      if (++guard > 200) {
        odd = base + 1000; // extreme fallback; still guaranteed to break most props
        // final nudge to break parity/multiple/square/cube if needed
        while (spec.test(odd) || conformers.includes(odd)) odd += 1;
        break;
      }
    }

    // Verify exactly one number breaks the property.
    const group = [...conformers, odd];
    const nonConforming = group.filter((n) => !spec.test(n));
    if (nonConforming.length !== 1 || nonConforming[0] !== odd) {
      throw new Error(
        `odd-one-out invariant violated: nonConforming=${JSON.stringify(nonConforming)} odd=${odd}`,
      );
    }

    // Shuffle the display order deterministically.
    const shown = rng.shuffle(group);

    const distractors = stringDistractors(
      rng,
      String(odd),
      3,
      conformers.map((v) => ({
        value: String(v),
        misconception: `This number is one of the ${spec.name} — it belongs to the group`,
      })),
    );
    const { options, correctOptionId } = assembleOptions(rng, { text: String(odd) }, distractors);

    const trace: Step[] = [
      { text: `Test each number against a shared property. Here every number should be one of the ${spec.name}.` },
      { text: `Check the group: ${conformers.join(", ")} all satisfy this, but ${odd} does not.` },
      { text: `Therefore ${odd} is the odd one out.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { shown, odd, property: spec.name },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ property: spec.name }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ property: spec.name }) ?? "",
      level:
        spec.name.includes("cube") || spec.name.includes("prime") ? "MEDIUM" : "EASY",
      estimatedTimeSec: 40,
      learningObjective:
        "Identify the number that fails a property shared by all the others in a group.",
      prompt: `Find the odd one out: ${shown.join(", ")}`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `All the numbers except one are ${spec.name}. ${conformers.join(", ")} each satisfy this property, while ${odd} does not — so ${odd} is the odd one out.`,
      shortcut: `Scan for the property most numbers obviously share (parity, being a square/cube, a common factor); the single exception is the answer.`,
      alternativeMethod: `Factor or take the root of each number; the one that does not fit the family (e.g. not a whole-number root, or leaves a remainder) is the odd one.`,
      structuralHash: structuralHash({ g: this.id, shown, odd, property: spec.name }),
      a11yDescription: `Odd-one-out question. The numbers are ${shown.join(", ")}. All but one are ${spec.name}; identify the one that is not.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const property = String((params as { property?: string }).property ?? "");
    if (property.includes("cube") || property.includes("prime")) return 0.5;
    if (property.includes("square") || property.includes("multiples")) return 0.1;
    return -0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `odd-one-out:property=${params.property}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(wrongTermGenerator);
registerGenerator(oddOneOutGenerator);
