// ============================================================================
// Verbal analogy (variations) — letter-pair analogies and mixed / choose-the-pair.
// ----------------------------------------------------------------------------
// Two generators that complement the existing v.analogy.number (logic.ts) and
// v.analogy.semantic (semantic.ts). Every answer is COMPUTED from an exact
// positional/arithmetic rule (never a lookup table), so it is provably correct;
// distractors encode the classic near-miss errors (wrong shift, reversed letters,
// opposite-letter A<->Z confusion, wrong arithmetic op, matching a look-alike
// relation). All randomness comes ONLY from ctx.rng (determinism guarantee).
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

// ---------------------------------------------------------------------------
// Letter helpers — positions are 1..26 (A=1 .. Z=26), so the "opposite" rule
// (27 - position) is exact. Conversion back wraps modulo 26 for shifts.
// ---------------------------------------------------------------------------

/** 'A' -> 1 ... 'Z' -> 26. */
const pos = (c: string): number => c.charCodeAt(0) - 64;
/** 1 -> 'A' ... 26 -> 'Z'; wraps (27 -> 'A', 0 -> 'Z'). */
const letter = (p: number): string => String.fromCharCode((((p - 1) % 26) + 26) % 26 + 65);

/** Shift every letter of a group by k positions (with A<->Z wrap). */
const shiftGroup = (group: string, k: number): string =>
  group
    .split("")
    .map((c) => letter(pos(c) + k))
    .join("");

/** Reverse the letter order of a group. */
const reverseGroup = (group: string): string => group.split("").reverse().join("");

/** Replace each letter by its opposite (A<->Z, B<->Y, …): position p -> 27 - p. */
const oppositeGroup = (group: string): string =>
  group
    .split("")
    .map((c) => letter(27 - pos(c)))
    .join("");

/** Build a group of `len` DISTINCT letters (so reverse != original always). */
function distinctLetterGroup(rng: GenContext["rng"], len: number): string {
  const positions = Array.from({ length: 26 }, (_, i) => i + 1); // 1..26
  return rng
    .sample(positions, len)
    .map((p) => letter(p))
    .join("");
}

// ===========================================================================
// 1) Letter-Pair Analogy — "AB : CD :: EF : ?"
// ---------------------------------------------------------------------------
// The transform maps the first pair to the second (so the shown example is
// self-consistent); the SAME transform applied to the third pair yields the
// answer. Transforms: shift by ±k, reverse, opposite-letter (27 - position).
// ===========================================================================

type LetterTransform = { kind: "shift"; k: number } | { kind: "reverse" } | { kind: "opposite" };

function applyTransform(t: LetterTransform, group: string): string {
  if (t.kind === "reverse") return reverseGroup(group);
  if (t.kind === "opposite") return oppositeGroup(group);
  return shiftGroup(group, t.k);
}

function describeTransform(t: LetterTransform): string {
  if (t.kind === "reverse") return "the letters are written in reverse order";
  if (t.kind === "opposite") {
    return "each letter is replaced by its opposite in the alphabet (A↔Z, B↔Y, …), i.e. position p becomes 27−p";
  }
  return t.k > 0
    ? `each letter moves ${t.k} place(s) forward in the alphabet`
    : `each letter moves ${Math.abs(t.k)} place(s) backward in the alphabet`;
}

export const letterAnalogyGenerator: Generator = {
  id: "v.analogy.letter",
  topic: "Analogies",
  subtopic: "Letter-Pair Analogy",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // Choose the transform.
    const kind = rng.pick(["shift", "reverse", "opposite"] as const);
    let t: LetterTransform;
    if (kind === "shift") {
      const k = rng.int(1, 6) * rng.sign(); // never 0 -> pair2 differs from pair1
      t = { kind: "shift", k };
    } else if (kind === "reverse") {
      t = { kind: "reverse" };
    } else {
      t = { kind: "opposite" };
    }

    const len = rng.int(2, 4);
    const group1 = distinctLetterGroup(rng, len);
    let group3 = distinctLetterGroup(rng, len);
    while (group3 === group1) group3 = distinctLetterGroup(rng, len); // keep pairs distinct

    const group2 = applyTransform(t, group1);
    const answer = applyTransform(t, group3);

    // Distractor pool. The trio shift(answer, +1 / -1 / +2) is always pairwise
    // distinct and != answer (deltas 1, -1, 2 are distinct and non-zero mod 26),
    // which guarantees stringDistractors can always return 3 distinct options.
    const candidates = [
      { value: shiftGroup(answer, 1), misconception: "Shifted one letter too far in the alphabet" },
      { value: shiftGroup(answer, -1), misconception: "Shifted one letter short in the alphabet" },
      { value: shiftGroup(answer, 2), misconception: "Over-shifted the letters by two extra places" },
      { value: reverseGroup(answer), misconception: "Reversed the letters of the answer as well" },
      { value: oppositeGroup(answer), misconception: "Confused the rule with the opposite-letter (A↔Z) rule" },
      { value: group2, misconception: "Copied the second pair instead of transforming the third" },
    ];
    const distractors = stringDistractors(rng, answer, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const ruleText = describeTransform(t);
    const trace: Step[] = [
      { text: `Compare the first pair: "${group1}" becomes "${group2}". Letter by letter, ${ruleText}.` },
      { text: `Apply the very same rule to the third group "${group3}".` },
      { text: `That gives "${answer}".` },
    ];

    const difficulty = this.predictDifficulty({ kind, len });
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { group1, group2, group3, answer, kind, k: kind === "shift" ? (t as { k: number }).k : null, len, rule: ruleText },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      logicSignature: this.diversityConfig?.extractLogicSignature({ kind, len }) ?? "",
      level: difficulty >= 0.5 ? "HARD" : difficulty >= 0 ? "MEDIUM" : "EASY",
      estimatedTimeSec: 45,
      learningObjective: "Infer a positional letter rule from a pair and apply it to a new pair.",
      prompt: `${group1} : ${group2} :: ${group3} : ?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The first pair shows that ${ruleText}. Applying the same rule to "${group3}" gives "${answer}".`,
      shortcut: `Number the alphabet A=1…Z=26. Compare the first group with its partner position-by-position to spot the rule, then apply it to the third group.`,
      alternativeMethod: `Write both groups of the first pair one above the other and look at how each letter changes; repeat that change on the third group.`,
      structuralHash: structuralHash({ g: this.id, group1, group3, answer, kind, k: kind === "shift" ? (t as { k: number }).k : null }),
      a11yDescription: `Letter-pair analogy. "${group1}" is to "${group2}" as "${group3}" is to what letter group? Find the group that completes the analogy.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const kind = String((params as { kind?: string }).kind ?? "shift");
    const len = Number((params as { len?: number }).len ?? 2);
    let b = kind === "opposite" ? 0.6 : kind === "reverse" ? 0.1 : -0.4;
    if (len >= 3) b += 0.2;
    if (len >= 4) b += 0.1;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `letter-analogy:kind=${params.kind}:len=${params.len}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ===========================================================================
// 2) Mixed & Choose-the-Pair — two random sub-modes.
// ===========================================================================

const shiftLetter = (c: string, k: number): string => letter(pos(c) + k);

type NumOp = { kind: "add"; k: number } | { kind: "mul"; r: number };
const applyNum = (op: NumOp, n: number): number => (op.kind === "add" ? n + op.k : n * op.r);

// --- Sub-mode (b) relations: curated so the correct pair is unambiguous. ----
interface PairRel {
  name: string;
  desc: string; // human phrase: "the second number is …"
  make: (n: number) => [number, number];
  holds: (a: number, b: number) => boolean;
  range: [number, number];
}

const PAIR_RELATIONS: PairRel[] = [
  { name: "doubling", desc: "the second number is double the first", make: (n) => [n, 2 * n], holds: (a, b) => b === 2 * a, range: [3, 12] },
  { name: "tripling", desc: "the second number is three times the first", make: (n) => [n, 3 * n], holds: (a, b) => b === 3 * a, range: [2, 9] },
  { name: "square", desc: "the second number is the square of the first", make: (n) => [n, n * n], holds: (a, b) => b === a * a, range: [3, 9] },
  { name: "add-ten", desc: "the second number is ten more than the first", make: (n) => [n, n + 10], holds: (a, b) => b === a + 10, range: [4, 20] },
  { name: "plus-five", desc: "the second number is five more than the first", make: (n) => [n, n + 5], holds: (a, b) => b === a + 5, range: [6, 25] },
  { name: "successor", desc: "the second number is one more than the first", make: (n) => [n, n + 1], holds: (a, b) => b === a + 1, range: [11, 40] },
];

const pairStr = (p: [number, number]): string => `${p[0]} : ${p[1]}`;

export const mixedAnalogyGenerator: Generator = {
  id: "v.analogy.mixed",
  topic: "Analogies",
  subtopic: "Mixed & Choose-the-Pair",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const mode = rng.bool() ? "num-letter" : "choose-pair";

    if (mode === "num-letter") {
      // ---- (a) number-letter mixed analogy: "B2 : D4 :: F6 : ?" -----------
      const kL = rng.int(1, 4) * rng.sign(); // letter shift, never 0
      const op: NumOp = rng.bool() ? { kind: "add", k: rng.int(1, 6) } : { kind: "mul", r: rng.int(2, 3) };

      const L1 = letter(rng.int(1, 20));
      const n1 = rng.int(1, 9);
      const L3 = letter(rng.int(1, 20));
      const n3 = rng.int(1, 9);

      const L2 = shiftLetter(L1, kL);
      const n2 = applyNum(op, n1);
      const ansLetter = shiftLetter(L3, kL);
      const ansNum = applyNum(op, n3);
      const answer = `${ansLetter}${ansNum}`;

      const numRuleText = op.kind === "add" ? `add ${op.k}` : `multiply by ${op.r}`;
      const otherOpNum = op.kind === "add" ? n3 * 2 : n3 + op.r; // "used the wrong operation"

      // Guaranteed trio: {shift kL+1 letter + ansNum, shift kL-1 letter + ansNum,
      // ansLetter + (ansNum+1)} — pairwise distinct and != answer.
      const candidates = [
        { value: `${shiftLetter(L3, kL + 1)}${ansNum}`, misconception: "Shifted the letter one place too far" },
        { value: `${shiftLetter(L3, kL - 1)}${ansNum}`, misconception: "Shifted the letter one place too short" },
        { value: `${ansLetter}${ansNum + 1}`, misconception: "Off by one on the number" },
        { value: `${ansLetter}${n3}`, misconception: "Forgot to change the number" },
        { value: `${ansLetter}${otherOpNum}`, misconception: "Used the wrong operation on the number" },
        { value: `${ansNum}${ansLetter}`, misconception: "Wrote the number before the letter" },
      ];
      const distractors = stringDistractors(rng, answer, 3, candidates);
      const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

      const letterRuleText =
        kL > 0 ? `the letter moves ${kL} place(s) forward` : `the letter moves ${Math.abs(kL)} place(s) backward`;
      const trace: Step[] = [
        { text: `Each term is a letter and a number. Read them as two separate rules using the first pair "${L1}${n1}" → "${L2}${n2}".` },
        { text: `For the letters ${letterRuleText}; for the numbers you ${numRuleText}.` },
        { text: `Apply both rules to "${L3}${n3}": ${L3}→${ansLetter} and ${n3}→${ansNum}, giving "${answer}".` },
      ];

      const difficulty = this.predictDifficulty({ mode, numOp: op.kind });
      return {
        generatorId: this.id,
        seed: ctx.seed,
        params: { mode, term1: `${L1}${n1}`, term2: `${L2}${n2}`, term3: `${L3}${n3}`, answer, kL, numOp: op.kind, numK: op.kind === "add" ? op.k : op.r },
        topic: this.topic,
        subtopic: this.subtopic,
        examTags: this.examTags,
      difficulty,
      logicSignature: this.diversityConfig?.extractLogicSignature({ mode, numOp: op.kind }) ?? "",
      level: difficulty >= 0.5 ? "HARD" : "MEDIUM",
      estimatedTimeSec: 50,
      learningObjective: "Track a letter rule and a number rule at once and complete a mixed analogy.",
      prompt: `${L1}${n1} : ${L2}${n2} :: ${L3}${n3} : ?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Split each term into its letter and number. From the first pair, ${letterRuleText} and the number rule is to ${numRuleText}. Applying both to "${L3}${n3}" gives "${answer}".`,
      shortcut: `Solve the letter and the number completely separately — find each rule from the first pair, then apply both to the third term.`,
      alternativeMethod: `Write the letter positions (A=1…Z=26) and the numbers in two rows; each row is a simple rule you extend independently.`,
      structuralHash: structuralHash({ g: this.id, mode, term3: `${L3}${n3}`, answer, kL }),
      a11yDescription: `Mixed letter-number analogy. "${L1}${n1}" is to "${L2}${n2}" as "${L3}${n3}" is to what? The letter and the number each follow their own rule.`,
    };
  }

    // ---- (b) choose the analogous pair ------------------------------------
    const baseIdx = rng.int(0, PAIR_RELATIONS.length - 1);
    const base = PAIR_RELATIONS[baseIdx];
    const baseVal = rng.int(base.range[0], base.range[1]);
    const basePair = base.make(baseVal);

    // Correct option: same relation, different value -> a distinct pair.
    const baseStr = pairStr(basePair);
    const used = new Set<string>([baseStr]);
    let correctVal = rng.int(base.range[0], base.range[1]);
    let correctPair = base.make(correctVal);
    let guardC = 0;
    while ((pairStr(correctPair) === baseStr || used.has(pairStr(correctPair))) && guardC < 100) {
      correctVal = rng.int(base.range[0], base.range[1]);
      correctPair = base.make(correctVal);
      guardC++;
    }
    // Deterministic fallback if the range was tiny (keeps correctness exact).
    if (pairStr(correctPair) === baseStr) {
      for (let v = base.range[0]; v <= base.range[1]; v++) {
        const p = base.make(v);
        if (pairStr(p) !== baseStr) {
          correctPair = p;
          break;
        }
      }
    }
    const correctStr = pairStr(correctPair);
    used.add(correctStr);

    // Distractors: other relations, each pair chosen so it does NOT satisfy the
    // base relation (unambiguous) and is a new string.
    const distractors: Array<{ text: string; misconception: string }> = [];
    for (const rel of rng.shuffle(PAIR_RELATIONS)) {
      if (distractors.length === 3) break;
      if (rel.name === base.name) continue;
      for (let v = rel.range[0]; v <= rel.range[1]; v++) {
        const p = rel.make(v);
        const s = pairStr(p);
        if (used.has(s)) continue;
        if (base.holds(p[0], p[1])) continue; // must NOT match the base relation
        used.add(s);
        distractors.push({ text: s, misconception: `Follows "${rel.desc}", not the given relationship` });
        break;
      }
    }

    // Exactness invariant: exactly ONE option (the correct one) satisfies the
    // base relation. Deterministic by construction; guard makes it provable.
    const allOptionStrs = [correctStr, ...distractors.map((d) => d.text)];
    const matchCount = allOptionStrs.filter((s) => {
      const [a, b] = s.split(" : ").map(Number);
      return base.holds(a, b);
    }).length;
    if (distractors.length !== 3 || matchCount !== 1) {
      throw new Error(`v.analogy.mixed choose-pair invariant violated for base=${base.name}`);
    }

    const { options, correctOptionId } = assembleOptions(rng, { text: correctStr }, distractors);
    const trace: Step[] = [
      { text: `Find the relationship in the given pair ${baseStr}: ${base.desc}.` },
      { text: `Test each option pair against that same relationship.` },
      { text: `Only ${correctStr} follows it (${base.desc}), so it is the analogous pair.` },
    ];

    const difficulty = this.predictDifficulty({ mode });
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { mode, relation: base.name, basePair, correctPair },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      logicSignature: this.diversityConfig?.extractLogicSignature({ mode, relation: base.name }) ?? "",
      level: "MEDIUM",
      estimatedTimeSec: 45,
      learningObjective: "Identify the relationship in a pair and pick another pair sharing the exact same relationship.",
      prompt: `In the pair ${baseStr}, the two terms are related in a certain way. Which of the following pairs shows the SAME relationship?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `In ${baseStr}, ${base.desc}. Among the options, only ${correctStr} follows the same rule.`,
      shortcut: `Put the relationship of the given pair into one short phrase (e.g. "double", "square", "+10"), then test each option against exactly that phrase.`,
      alternativeMethod: `Compute the ratio and the difference of the given pair; whichever is clean is the rule — find the option with the same ratio or difference.`,
      structuralHash: structuralHash({ g: this.id, mode, relation: base.name, basePair, correctPair }),
      a11yDescription: `Choose-the-pair analogy. The given pair is ${baseStr}. Choose the option pair that shows the same relationship.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const mode = String((params as { mode?: string }).mode ?? "");
    if (mode === "choose-pair") return 0.3;
    const numOp = String((params as { numOp?: string }).numOp ?? "add");
    return numOp === "mul" ? 0.5 : 0.2;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `mixed-analogy:mode=${params.mode}:numOp=${params.numOp ?? ""}:relation=${params.relation ?? ""}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(letterAnalogyGenerator);
registerGenerator(mixedAnalogyGenerator);
