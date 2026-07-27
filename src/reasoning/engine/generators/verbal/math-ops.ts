// ============================================================================
// Verbal mathematical operations — SSC CGL style symbol-logic puzzles.
// ----------------------------------------------------------------------------
// Two generators:
//   1. Symbol substitution: operators are scrambled; substitute the REAL
//      operators, evaluate with correct precedence, and find the value.
//   2. Sign/number interchange: a deliberately WRONG equation, and exactly one
//      candidate interchange restores truth (verified by re-evaluating each).
// Both compute the answer exactly from the construction, so correctness is
// provable and distractors encode concrete misconceptions.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI", "State PSC"];

// ---------------------------------------------------------------------------
// Shared operator machinery
// ---------------------------------------------------------------------------

type Op = "+" | "-" | "*" | "/";
const OPS: Op[] = ["+", "-", "*", "/"];
/** Display glyphs (× ÷ − are the exam glyphs; kept distinct from ASCII ops). */
const GLYPH: Record<Op, string> = { "+": "+", "-": "−", "*": "×", "/": "÷" };

/** Apply a single binary operator exactly (division is exact rational here). */
function applyOp(op: Op, a: number, b: number): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return a / b;
  }
}

/**
 * Evaluate `nums` interleaved with `ops` using BODMAS: first pass handles
 * × and ÷ left-to-right, second pass handles + and − left-to-right.
 * nums.length === ops.length + 1.
 */
function evalBodmas(nums: number[], ops: Op[]): number {
  const vals = nums.slice();
  const oper = ops.slice();
  // First pass: * and /
  for (let i = 0; i < oper.length; ) {
    if (oper[i] === "*" || oper[i] === "/") {
      const r = applyOp(oper[i], vals[i], vals[i + 1]);
      vals.splice(i, 2, r);
      oper.splice(i, 1);
    } else {
      i++;
    }
  }
  // Second pass: + and -
  let acc = vals[0];
  for (let i = 0; i < oper.length; i++) {
    acc = applyOp(oper[i], acc, vals[i + 1]);
  }
  return acc;
}

/** Evaluate strictly left-to-right, ignoring precedence (a misconception). */
function evalLeftToRight(nums: number[], ops: Op[]): number {
  let acc = nums[0];
  for (let i = 0; i < ops.length; i++) {
    acc = applyOp(ops[i], acc, nums[i + 1]);
  }
  return acc;
}

const isInt = (x: number): boolean => Number.isFinite(x) && Math.abs(x - Math.round(x)) < 1e-9;

// ===========================================================================
// 1. Symbol substitution
// ===========================================================================

interface SymbolSpec {
  /** Display operators as written in the puzzle (glyph order between numbers). */
  displayOps: Op[];
  /** The scramble map: display symbol → real operator. */
  map: Record<Op, Op>;
  nums: number[];
  answer: number;
}

/** Random derangement-ish permutation of the four operators (not identity). */
function scrambleMap(rng: GenContext["rng"]): Record<Op, Op> {
  let perm: Op[] = OPS;
  // Reshuffle until it is not the identity mapping (so at least one symbol moves).
  for (let tries = 0; tries < 20; tries++) {
    perm = rng.shuffle(OPS);
    if (perm.some((p, i) => p !== OPS[i])) break;
  }
  const map = {} as Record<Op, Op>;
  OPS.forEach((sym, i) => {
    map[sym] = perm[i];
  });
  return map;
}

function buildSymbol(rng: GenContext["rng"]): SymbolSpec {
  for (let attempt = 0; attempt < 400; attempt++) {
    const map = scrambleMap(rng);
    const count = rng.int(3, 4); // 3 or 4 numbers
    const displayOps: Op[] = [];
    for (let i = 0; i < count - 1; i++) displayOps.push(rng.pick(OPS));
    // Ensure at least one multiplicative real op appears so precedence matters.
    const realOps = displayOps.map((s) => map[s]);
    if (!realOps.some((o) => o === "*" || o === "/")) continue;

    const nums: number[] = [];
    for (let i = 0; i < count; i++) nums.push(rng.int(2, 12));

    // Real division must be clean where it occurs, and final answer integer.
    let ok = true;
    // Quick structural check: any real "/" needs its right operand to divide
    // cleanly AFTER the * / pass — safest is to just evaluate and test integrality.
    const answer = evalBodmas(nums, realOps);
    if (!isInt(answer)) ok = false;
    // Also require each real division to be exact at the point of application to
    // avoid fractional intermediates leaking into wrong-precedence distractors.
    if (ok) {
      // Re-run the * / pass manually to check each division is integer.
      const vals = nums.slice();
      const oper = realOps.slice();
      for (let i = 0; i < oper.length && ok; ) {
        if (oper[i] === "*" || oper[i] === "/") {
          if (oper[i] === "/" && (vals[i + 1] === 0 || !isInt(vals[i] / vals[i + 1]))) ok = false;
          const r = applyOp(oper[i], vals[i], vals[i + 1]);
          vals.splice(i, 2, r);
          oper.splice(i, 1);
        } else {
          i++;
        }
      }
    }
    if (!ok) continue;
    if (Math.abs(answer) > 200) continue; // keep answers plausible-sized

    return { displayOps, map, nums, answer: Math.round(answer) };
  }
  // Deterministic fallback: "+ means ×" on 2, 3, 4  → 2×3×4 = 24-ish.
  const map = { "+": "*", "-": "+", "*": "/", "/": "-" } as Record<Op, Op>;
  const nums = [6, 3, 2];
  const displayOps: Op[] = ["+", "*"]; // real: * then / → 6*3/2 = 9
  const answer = evalBodmas(nums, displayOps.map((s) => map[s]));
  return { displayOps, map, nums, answer: Math.round(answer) };
}

export const symbolSubstitutionGenerator: Generator = {
  id: "v.math.symbol-substitution",
  topic: "Mathematical Operations",
  subtopic: "Symbol Substitution",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { displayOps, map, nums, answer } = buildSymbol(rng);
    const realOps = displayOps.map((s) => map[s]);

    // Human-readable "If … means …" legend, in a fixed operator order.
    const legend = OPS.map((sym) => `${GLYPH[sym]} means ${GLYPH[map[sym]]}`).join(", ");
    // The expression as displayed (with scrambled glyphs).
    const exprParts: string[] = [String(nums[0])];
    displayOps.forEach((s, i) => {
      exprParts.push(GLYPH[s], String(nums[i + 1]));
    });
    const exprStr = exprParts.join(" ");
    // The substituted (real) expression, for the explanation.
    const realParts: string[] = [String(nums[0])];
    realOps.forEach((o, i) => {
      realParts.push(GLYPH[o], String(nums[i + 1]));
    });
    const realStr = realParts.join(" ");

    // Distractors:
    //   - left-to-right without precedence (ignored BODMAS)
    //   - used the DISPLAYED operators (forgot to substitute)
    //   - off-by sign
    const wrongLtr = evalLeftToRight(nums, realOps);
    const wrongUnsub = evalBodmas(nums, displayOps); // used displayed ops, correct precedence
    const wrongUnsubLtr = evalLeftToRight(nums, displayOps);
    const distractors = numericDistractors(rng, answer, 3, [
      { value: Math.round(wrongLtr), misconception: "Evaluated left-to-right, ignoring × ÷ before + −" },
      { value: Math.round(wrongUnsub), misconception: "Used the printed symbols instead of the substituted operators" },
      { value: Math.round(wrongUnsubLtr), misconception: "Used printed symbols AND ignored precedence" },
      { value: -answer, misconception: "Sign error in the final subtraction/addition" },
      { value: answer + 1, misconception: "Off-by-one arithmetic slip" },
      { value: answer - 1, misconception: "Off-by-one arithmetic slip" },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const trace: Step[] = [
      { text: `Read the code: ${legend}.` },
      { text: `Rewrite ${exprStr} by replacing each printed symbol with its real operator: ${realStr}.` },
      { text: `Apply BODMAS — do × and ÷ first, then + and −: ${realStr} = ${answer}.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { displayOps, map, nums, answer, realOps },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ count: nums.length, realOps }),
      level: nums.length >= 4 ? "SSC" : "MEDIUM",
      estimatedTimeSec: 55,
      learningObjective: "Substitute coded operators for their real meanings and evaluate using correct precedence (BODMAS).",
      prompt: `If ${legend}, then find the value of:  ${exprStr}`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The code says ${legend}. Substituting into ${exprStr} gives ${realStr}. Doing × and ÷ before + and − yields ${answer}.`,
      shortcut: `Rewrite the whole line with real operators first, THEN evaluate — never mix substitution and arithmetic in one pass.`,
      alternativeMethod: `Underline every × and ÷ (after substitution), compute those chunks, then finish with the + and − from left to right.`,
      structuralHash: structuralHash({ g: this.id, nums, realOps, answer }),
      a11yDescription: `Symbol substitution question. Using the code ${legend}, evaluate the expression ${exprStr} and pick its value.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ displayOps, map, nums, answer, realOps } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const count = Number((params as { count?: number }).count ?? 3);
    const realOps = (params as { realOps?: Op[] }).realOps ?? [];
    const hasDiv = realOps.includes("/");
    let b = count >= 4 ? 0.7 : 0.2;
    if (hasDiv) b += 0.2;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `math:symbol-substitution:count=${(params as any).nums?.length}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ===========================================================================
// 2. Sign / number interchange
// ===========================================================================

type InterchangeKind = "ops" | "nums";
interface Interchange {
  kind: InterchangeKind;
  /** For "ops": the two operator glyphs to swap. For "nums": the two number values to swap. */
  a: string;
  b: string;
  label: string;
}

interface SignSpec {
  /** The (wrong) equation shown to the solver. */
  lhsNums: number[];
  lhsOps: Op[];
  rhs: number;
  /** Candidate interchanges; exactly one fixes the equation. */
  candidates: Interchange[];
  /** Index of the correct candidate. */
  correctIdx: number;
  correctLabel: string;
}

/** Apply an operator interchange to a fresh copy of the ops list. */
function applyOpsInterchange(ops: Op[], x: Op, y: Op): Op[] {
  return ops.map((o) => (o === x ? y : o === y ? x : o));
}

/** Apply a number interchange (swap all occurrences of value x and y). */
function applyNumsInterchange(nums: number[], x: number, y: number): number[] {
  return nums.map((n) => (n === x ? y : n === y ? x : n));
}

function opFromGlyph(g: string): Op {
  const entry = (Object.keys(GLYPH) as Op[]).find((o) => GLYPH[o] === g);
  if (!entry) throw new Error(`bad glyph ${g}`);
  return entry;
}

function evalEquationStr(nums: number[], ops: Op[]): number {
  return evalBodmas(nums, ops);
}

/** Does a given interchange make lhs === rhs? */
function interchangeWorks(spec: Omit<SignSpec, "candidates" | "correctIdx" | "correctLabel">, ic: Interchange): boolean {
  if (ic.kind === "ops") {
    const x = opFromGlyph(ic.a);
    const y = opFromGlyph(ic.b);
    const newOps = applyOpsInterchange(spec.lhsOps, x, y);
    return isInt(evalEquationStr(spec.lhsNums, newOps)) && Math.abs(evalEquationStr(spec.lhsNums, newOps) - spec.rhs) < 1e-9;
  } else {
    const x = Number(ic.a);
    const y = Number(ic.b);
    const newNums = applyNumsInterchange(spec.lhsNums, x, y);
    return Math.abs(evalEquationStr(newNums, spec.lhsOps) - spec.rhs) < 1e-9;
  }
}

function buildSign(rng: GenContext["rng"]): SignSpec {
  for (let attempt = 0; attempt < 600; attempt++) {
    const swapKind: InterchangeKind = rng.bool() ? "ops" : "nums";
    const count = rng.int(3, 4);

    // Build a TRUE equation with distinct small numbers and simple ops.
    const nums: number[] = [];
    const usedNums = new Set<number>();
    for (let i = 0; i < count; i++) {
      let v = rng.int(2, 12);
      let guard = 0;
      while (usedNums.has(v) && guard++ < 20) v = rng.int(2, 12);
      usedNums.add(v);
      nums.push(v);
    }
    const ops: Op[] = [];
    for (let i = 0; i < count - 1; i++) ops.push(rng.pick(OPS));
    // Require the true equation to be integer-valued and clean divisions.
    const trueVal = evalBodmas(nums, ops);
    if (!isInt(trueVal)) continue;
    // Reject fractional intermediate divisions.
    {
      const vals = nums.slice();
      const oper = ops.slice();
      let clean = true;
      for (let i = 0; i < oper.length && clean; ) {
        if (oper[i] === "*" || oper[i] === "/") {
          if (oper[i] === "/" && (vals[i + 1] === 0 || !isInt(vals[i] / vals[i + 1]))) clean = false;
          vals.splice(i, 2, applyOp(oper[i], vals[i], vals[i + 1]));
          oper.splice(i, 1);
        } else i++;
      }
      if (!clean) continue;
    }
    const rhs = Math.round(trueVal);

    // Now create the WRONG equation by applying the intended interchange in
    // reverse: the "correct" candidate is exactly the swap that restores truth.
    let displayNums = nums.slice();
    let displayOps = ops.slice();
    let correct: Interchange;

    if (swapKind === "ops") {
      // Pick two DISTINCT operators that actually appear and whose swap changes value.
      const present = [...new Set(ops)];
      if (present.length < 2) continue;
      const pair = rng.sample(present, 2) as Op[];
      const [x, y] = pair;
      // The displayed equation swaps x<->y (so it's wrong); solver swaps back.
      displayOps = applyOpsInterchange(ops, x, y);
      // Must be wrong now, and the restoring swap is (x,y).
      if (Math.abs(evalBodmas(displayNums, displayOps) - rhs) < 1e-9) continue; // swap didn't change value
      correct = { kind: "ops", a: GLYPH[x], b: GLYPH[y], label: `${GLYPH[x]} and ${GLYPH[y]}` };
    } else {
      // Swap two DISTINCT number values that both appear.
      const pool = [...new Set(displayNums)];
      if (pool.length < 2) continue;
      const [x, y] = rng.sample(pool, 2) as number[];
      displayNums = applyNumsInterchange(nums, x, y);
      if (Math.abs(evalBodmas(displayNums, displayOps) - rhs) < 1e-9) continue; // swap didn't change value
      correct = { kind: "nums", a: String(x), b: String(y), label: `${x} and ${y}` };
    }

    const specCore = { lhsNums: displayNums, lhsOps: displayOps, rhs };

    // Verify the correct candidate really fixes it.
    if (!interchangeWorks(specCore, correct)) continue;

    // Build 3 distractor interchanges that genuinely FAIL.
    const distractorPool: Interchange[] = [];
    const glyphs = displayOps.map((o) => GLYPH[o]);
    const glyphSet = [...new Set(glyphs)];
    // op-pair candidates (from ops present in the displayed eq)
    for (let i = 0; i < glyphSet.length; i++) {
      for (let j = i + 1; j < glyphSet.length; j++) {
        distractorPool.push({ kind: "ops", a: glyphSet[i], b: glyphSet[j], label: `${glyphSet[i]} and ${glyphSet[j]}` });
      }
    }
    // Also allow op pairs including operators NOT present (still a valid "swap none" -> no change, fails).
    for (let i = 0; i < OPS.length; i++) {
      for (let j = i + 1; j < OPS.length; j++) {
        distractorPool.push({ kind: "ops", a: GLYPH[OPS[i]], b: GLYPH[OPS[j]], label: `${GLYPH[OPS[i]]} and ${GLYPH[OPS[j]]}` });
      }
    }
    // number-pair candidates
    const numPool = [...new Set(displayNums)];
    for (let i = 0; i < numPool.length; i++) {
      for (let j = i + 1; j < numPool.length; j++) {
        distractorPool.push({ kind: "nums", a: String(numPool[i]), b: String(numPool[j]), label: `${numPool[i]} and ${numPool[j]}` });
      }
    }

    const correctSig = `${correct.kind}:${[correct.a, correct.b].sort().join("-")}`;
    const chosen: Interchange[] = [];
    const seenSig = new Set<string>([correctSig]);
    for (const cand of rng.shuffle(distractorPool)) {
      if (chosen.length === 3) break;
      const sig = `${cand.kind}:${[cand.a, cand.b].sort().join("-")}`;
      if (seenSig.has(sig)) continue;
      if (interchangeWorks(specCore, cand)) continue; // must FAIL
      seenSig.add(sig);
      chosen.push(cand);
    }
    if (chosen.length < 3) continue;

    // Assemble candidate list (unshuffled here; assembleOptions shuffles later).
    const candidates = [correct, ...chosen];
    return {
      lhsNums: displayNums,
      lhsOps: displayOps,
      rhs,
      candidates,
      correctIdx: 0,
      correctLabel: correct.label,
    };
  }
  // Deterministic fallback: 6 ÷ 2 + 4 = 7, displayed with + and ÷ swapped.
  // true: 6 ÷ 2 + 4 = 3 + 4 = 7. Wrong display: 6 + 2 ÷ 4 ... build minimal.
  const nums = [6, 2, 4];
  const ops: Op[] = ["/", "+"]; // 6/2+4 = 7
  const rhs = 7;
  const displayOps = applyOpsInterchange(ops, "/", "+"); // ["+","/"] -> 6 + 2/4 = 6.5 (wrong)
  const correct: Interchange = { kind: "ops", a: GLYPH["/"], b: GLYPH["+"], label: `${GLYPH["/"]} and ${GLYPH["+"]}` };
  const chosen: Interchange[] = [
    { kind: "ops", a: GLYPH["+"], b: GLYPH["*"], label: `${GLYPH["+"]} and ${GLYPH["*"]}` },
    { kind: "nums", a: "6", b: "2", label: `6 and 2` },
    { kind: "nums", a: "6", b: "4", label: `6 and 4` },
  ];
  return { lhsNums: nums, lhsOps: displayOps, rhs, candidates: [correct, ...chosen], correctIdx: 0, correctLabel: correct.label };
}

function equationString(nums: number[], ops: Op[], rhs: number): string {
  const parts: string[] = [String(nums[0])];
  ops.forEach((o, i) => {
    parts.push(GLYPH[o], String(nums[i + 1]));
  });
  return `${parts.join(" ")} = ${rhs}`;
}

export const signInterchangeGenerator: Generator = {
  id: "v.math.sign-interchange",
  topic: "Mathematical Operations",
  subtopic: "Interchange of Signs/Numbers",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const spec = buildSign(rng);
    const correct = spec.candidates[spec.correctIdx];
    const eqStr = equationString(spec.lhsNums, spec.lhsOps, spec.rhs);

    // Options are the interchange labels (text). Correct is `correct.label`.
    const correctText = `Interchange ${correct.label}`;
    const distractors = stringDistractors(
      rng,
      correctText,
      3,
      spec.candidates
        .filter((_, i) => i !== spec.correctIdx)
        .map((c) => ({
          value: `Interchange ${c.label}`,
          misconception:
            c.kind === "ops" ? "Swapping these operators does not balance the equation" : "Swapping these numbers does not balance the equation",
        })),
    );
    const { options, correctOptionId } = assembleOptions(rng, { text: correctText }, distractors);

    // Show the resulting correct equation in the explanation.
    let fixedNums = spec.lhsNums.slice();
    let fixedOps = spec.lhsOps.slice();
    if (correct.kind === "ops") {
      fixedOps = applyOpsInterchange(spec.lhsOps, opFromGlyph(correct.a), opFromGlyph(correct.b));
    } else {
      fixedNums = applyNumsInterchange(spec.lhsNums, Number(correct.a), Number(correct.b));
    }
    const fixedEqStr = equationString(fixedNums, fixedOps, spec.rhs);
    const fixedVal = evalBodmas(fixedNums, fixedOps);

    const trace: Step[] = [
      { text: `As written, ${eqStr} is false — check: the left side does not equal ${spec.rhs}.` },
      { text: `Try each interchange and re-evaluate with BODMAS. Only interchanging ${correct.label} works.` },
      { text: `After interchanging ${correct.label}: ${fixedEqStr} → left side = ${fixedVal} = ${spec.rhs}. ✓` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: {
        lhsNums: spec.lhsNums,
        lhsOps: spec.lhsOps,
        rhs: spec.rhs,
        candidates: spec.candidates,
        correctLabel: spec.correctLabel,
        correctKind: correct.kind,
      },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ kind: correct.kind, count: spec.lhsNums.length }),
      level: spec.lhsNums.length >= 4 ? "SSC" : "MEDIUM",
      estimatedTimeSec: 60,
      learningObjective: "Test candidate sign/number interchanges by re-evaluating the equation under BODMAS to find the one that makes it true.",
      prompt: `The equation ${eqStr} is incorrect. Which interchange of ${correct.kind === "ops" ? "signs" : "numbers"} (from the options) makes it correct?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The equation ${eqStr} is wrong. Interchanging ${correct.label} turns it into ${fixedEqStr}, whose left side evaluates (BODMAS) to ${fixedVal}, matching the right side ${spec.rhs}. The other interchanges leave it unequal.`,
      shortcut: `Don't solve algebraically — just apply each option to the equation and evaluate; stop at the first that balances.`,
      alternativeMethod: `Estimate the target: if the RHS is much larger than a naive read, a swap involving × or a bigger number is usually the fix.`,
      structuralHash: structuralHash({ g: this.id, nums: spec.lhsNums, ops: spec.lhsOps, rhs: spec.rhs, fix: spec.correctLabel }),
      a11yDescription: `Interchange question. The equation ${eqStr} is incorrect. Choose which pair to interchange so that, after re-evaluating with order of operations, both sides are equal.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ lhsNums: spec.lhsNums, lhsOps: spec.lhsOps, rhs: spec.rhs, correctLabel: spec.correctLabel, correctKind: correct.kind } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const kind = String((params as { kind?: string }).kind ?? "ops");
    const count = Number((params as { count?: number }).count ?? 3);
    let b = kind === "nums" ? 0.8 : 0.5;
    if (count >= 4) b += 0.2;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `math:sign-interchange:kind=${params.correctKind}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(symbolSubstitutionGenerator);
registerGenerator(signInterchangeGenerator);
