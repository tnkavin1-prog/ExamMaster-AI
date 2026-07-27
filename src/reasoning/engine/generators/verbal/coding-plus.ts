// ============================================================================
// Verbal coding (extended) — number coding and conditional/substitution coding.
// ----------------------------------------------------------------------------
// SSC CGL style coding-decoding beyond the plain letter-shift cipher already
// covered by v.coding.letter-shift. Every code is generated FROM a fully
// deterministic, re-derivable rule, so the answer is computed exactly and can
// be re-verified by applying the same rule. Distractors encode the classic
// near-miss errors real candidates make (wrong offset, reversed word, A=0 vs
// A=1 confusion, forgetting the twist, etc.).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS Clerk", "CPRI", "State PSC"];

// Alphabet helpers (A=0 .. Z=25 internally; wrap-around modulo 26).
const A = "A".charCodeAt(0);
const toLetter = (n: number): string => String.fromCharCode(A + (((n % 26) + 26) % 26));
const fromLetter = (c: string): number => c.charCodeAt(0) - A; // A=0 .. Z=25
/** 1-based alphabet position (A=1 .. Z=26). */
const pos1 = (c: string): number => fromLetter(c) + 1;

const CODE_WORDS = ["TIGER", "PLANT", "HORSE", "BRAVE", "LIGHT", "STONE", "CRANE", "FROST", "GRACE", "DRIVE", "SPARK", "GLOBE"];

// ---------------------------------------------------------------------------
// 1. Number Coding — a word is coded by letter positions under a linear rule.
//    rule: value(letter) = pos1(letter) * k + c   (A=1..Z=26)
//    with (k, c) chosen so the mapping is unambiguous per letter.
// ---------------------------------------------------------------------------

/** Encode a word to a hyphen-joined number string under value = pos1*k + c. */
function encodeNumber(word: string, k: number, c: number): string {
  return word
    .split("")
    .map((ch) => pos1(ch) * k + c)
    .join("-");
}

export const numberCodingGenerator: Generator = {
  id: "v.coding.number",
  topic: "Coding-Decoding",
  subtopic: "Number Coding",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    // Linear rule value = pos1*k + c. k in {1,2,3}, c in {0,1,2} (not both trivial-only).
    const k = rng.int(1, 3);
    const c = rng.int(0, 2);
    const [sample, target] = rng.sample(CODE_WORDS, 2);

    const sampleCode = encodeNumber(sample, k, c);
    const answer = encodeNumber(target, k, c); // exact, provable

    // Human-readable rule description.
    const ruleText =
      k === 1 && c === 0
        ? "replace each letter by its position in the alphabet (A=1 … Z=26)"
        : k === 1
          ? `take each letter's position (A=1 … Z=26) and add ${c}`
          : c === 0
            ? `multiply each letter's position (A=1 … Z=26) by ${k}`
            : `multiply each letter's position (A=1 … Z=26) by ${k}, then add ${c}`;

    // Distractor generators — each encodes a common, distinct error.
    const zeroBased = target // A=0 confusion: uses pos-1 instead of pos
      .split("")
      .map((ch) => fromLetter(ch) * k + c)
      .join("-");
    const wrongOffset = encodeNumber(target, k, c + 1); // added one too many
    const wrongOffsetLow = encodeNumber(target, k, Math.max(0, c - 1)); // one too few
    const reversedCode = answer.split("-").reverse().join("-"); // reversed the code
    const wrongMultiplier = encodeNumber(target, k + 1, c); // scaled wrong

    const distractors = stringDistractors(rng, answer, 3, [
      { value: zeroBased, misconception: "Used A=0 … Z=25 instead of A=1 … Z=26" },
      { value: wrongOffset, misconception: `Added ${c + 1} instead of ${c}` },
      { value: wrongOffsetLow, misconception: `Added ${Math.max(0, c - 1)} instead of ${c}` },
      { value: reversedCode, misconception: "Wrote the letter codes in reverse order" },
      { value: wrongMultiplier, misconception: `Multiplied the position by ${k + 1} instead of ${k}` },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const firstLetter = target[0];
    const trace: Step[] = [
      { text: `From the example, "${sample}" → ${sampleCode}. Match each letter to its number: the rule is to ${ruleText}.` },
      { text: `Apply the rule to "${target}" letter by letter. For example "${firstLetter}" is position ${pos1(firstLetter)}, giving ${pos1(firstLetter) * k + c}.` },
      { text: `Doing this for every letter of "${target}" gives ${answer}.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { sample, sampleCode, target, k, c, answer, rule: ruleText },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ k, c }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ k, c }) ?? "",
      level: k === 1 && c === 0 ? "EASY" : k >= 2 && c >= 1 ? "MEDIUM" : "EASY",
      estimatedTimeSec: 45,
      learningObjective: "Infer a positional number-coding rule from an example and apply it to a new word.",
      prompt: `In a certain code, "${sample}" is written as ${sampleCode}. How is "${target}" written in that code?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Each letter is replaced by a number using its alphabet position (A=1 … Z=26): the rule is to ${ruleText}. Applying it to "${target}" gives ${answer}.`,
      shortcut: `Compare the first letter of the sample word with its first code number to recover the rule (position × k + c), then apply it to each letter.`,
      alternativeMethod: `Write A=1 … Z=26 above the alphabet; for each letter read off its position and run it through the same arithmetic.`,
      structuralHash: structuralHash({ g: this.id, target, k, c, answer }),
      a11yDescription: `Number coding question. The word "${sample}" is coded as ${sampleCode}. Determine the numeric code for "${target}".`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const k = Number((params as { k?: number }).k ?? 1);
    const c = Number((params as { c?: number }).c ?? 0);
    let b = -0.5;
    if (k >= 2) b += 0.3;
    if (c >= 1) b += 0.2;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `number-coding:k=${params.k}:c=${params.c}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 2. Conditional / Substitution Coding — keyword (Caesar) substitution cipher
//    with a per-position "twist": each letter is shifted by (base + position),
//    i.e. plaintext letter at index i maps to shift (base + i) forward.
//    Fully deterministic and re-derivable from (base) alone, since positions
//    are fixed by the word.
// ---------------------------------------------------------------------------

/** Encode: letter at index i shifts forward by (base + i), wrapping A..Z. */
function encodeConditional(word: string, base: number): string {
  return word
    .split("")
    .map((ch, i) => toLetter(fromLetter(ch) + base + i))
    .join("");
}

/** Decode: inverse of encodeConditional (shift back by base + i). */
function decodeConditional(code: string, base: number): string {
  return code
    .split("")
    .map((ch, i) => toLetter(fromLetter(ch) - base - i))
    .join("");
}

export const conditionalCodingGenerator: Generator = {
  id: "v.coding.conditional",
  topic: "Coding-Decoding",
  subtopic: "Conditional/Substitution Coding",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const base = rng.int(1, 3); // starting shift
    const decodeMode = rng.bool(); // ask to decode instead of encode
    const [sample, target] = rng.sample(CODE_WORDS, 2);

    const sampleCode = encodeConditional(sample, base);

    // Present the sample as WORD → CODE either way; the question asks to
    // encode `target` (decodeMode=false) or decode `targetCode` (decodeMode=true).
    let promptText: string;
    let answer: string;
    let learningObjective: string;
    let a11y: string;

    if (!decodeMode) {
      answer = encodeConditional(target, base);
      promptText = `In a certain code language, "${sample}" is written as "${sampleCode}". Using the same rule, how is "${target}" written?`;
      learningObjective = "Infer a position-dependent substitution rule from an example and encode a new word.";
      a11y = `Substitution coding question. "${sample}" is coded as "${sampleCode}". Encode "${target}" using the same rule.`;
    } else {
      const targetCode = encodeConditional(target, base);
      answer = target; // decode gives back the plaintext word
      promptText = `In a certain code language, "${sample}" is written as "${sampleCode}". Using the same rule, which word is written as "${targetCode}"?`;
      learningObjective = "Infer a position-dependent substitution rule from an example and decode a coded word.";
      a11y = `Substitution decoding question. "${sample}" is coded as "${sampleCode}". Decode "${targetCode}" using the same rule.`;
    }

    // VERIFY: re-derive the answer by applying the deterministic rule again.
    const check = decodeMode ? decodeConditional(encodeConditional(target, base), base) : encodeConditional(target, base);
    if (check !== answer) {
      throw new Error(`v.coding.conditional: rule not re-derivable (${check} !== ${answer})`);
    }

    // Distractors encode common, distinct errors.
    let candidates: Array<{ value: string; misconception: string }>;
    if (!decodeMode) {
      const constantShift = target // ignored the +i twist: constant shift by base
        .split("")
        .map((ch) => toLetter(fromLetter(ch) + base))
        .join("");
      const offBaseHigh = encodeConditional(target, base + 1); // wrong starting shift
      const offBaseLow = encodeConditional(target, Math.max(0, base - 1));
      const backwards = target // shifted backward instead of forward
        .split("")
        .map((ch, i) => toLetter(fromLetter(ch) - base - i))
        .join("");
      const oneIndexed = target // started the position twist at 1 instead of 0
        .split("")
        .map((ch, i) => toLetter(fromLetter(ch) + base + i + 1))
        .join("");
      candidates = [
        { value: constantShift, misconception: `Applied a constant shift of ${base} and ignored the +position twist` },
        { value: offBaseHigh, misconception: `Started the shift at ${base + 1} instead of ${base}` },
        { value: offBaseLow, misconception: `Started the shift at ${Math.max(0, base - 1)} instead of ${base}` },
        { value: backwards, misconception: "Shifted backward instead of forward" },
        { value: oneIndexed, misconception: "Started counting positions from 1 instead of 0" },
      ];
    } else {
      const targetCode = encodeConditional(target, base);
      const constantShift = targetCode // ignored the +i twist when decoding
        .split("")
        .map((ch) => toLetter(fromLetter(ch) - base))
        .join("");
      const offBaseHigh = decodeConditional(targetCode, base + 1);
      const offBaseLow = decodeConditional(targetCode, Math.max(0, base - 1));
      const forwards = targetCode // decoded in the wrong direction
        .split("")
        .map((ch, i) => toLetter(fromLetter(ch) + base + i))
        .join("");
      const oneIndexed = targetCode
        .split("")
        .map((ch, i) => toLetter(fromLetter(ch) - base - i - 1))
        .join("");
      candidates = [
        { value: constantShift, misconception: `Decoded with a constant shift of ${base} and ignored the +position twist` },
        { value: offBaseHigh, misconception: `Used starting shift ${base + 1} instead of ${base}` },
        { value: offBaseLow, misconception: `Used starting shift ${Math.max(0, base - 1)} instead of ${base}` },
        { value: forwards, misconception: "Shifted the wrong way when decoding" },
        { value: oneIndexed, misconception: "Started counting positions from 1 instead of 0" },
      ];
    }

    const distractors = stringDistractors(rng, answer, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const shownCode = decodeMode ? encodeConditional(target, base) : sampleCode;
    const trace: Step[] = [
      { text: `Compare "${sample}" with its code "${sampleCode}" letter by letter: the 1st letter moves ${base}, the 2nd moves ${base + 1}, the 3rd moves ${base + 2}, and so on — each position shifts one more than the last, starting at ${base}.` },
      {
        text: decodeMode
          ? `To decode "${shownCode}", shift each letter BACKWARD by (${base} + its position index, starting at 0), wrapping A↔Z.`
          : `To encode "${target}", shift each letter FORWARD by (${base} + its position index, starting at 0), wrapping A↔Z.`,
      },
      { text: `Carrying this out gives "${answer}".` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { sample, sampleCode, target, base, decodeMode, answer },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ base, decodeMode }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ base, decodeMode }) ?? "",
      level: decodeMode ? "MEDIUM" : "MEDIUM",
      estimatedTimeSec: 55,
      learningObjective,
      prompt: promptText,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The rule shifts each letter forward by (${base} + its position, counting the first letter as position 0), wrapping A↔Z. ${decodeMode ? "Reversing this to decode" : "Applying this to encode"} gives "${answer}".`,
      shortcut: `Line up the sample word and its code; the gap grows by 1 at each position. Recover the starting gap, then step it up by one per letter.`,
      alternativeMethod: `Number the alphabet A=0 … Z=25, add (${base} + position) to each letter's number modulo 26, and convert back (subtract to decode).`,
      structuralHash: structuralHash({ g: this.id, target, base, decodeMode, answer }),
      a11yDescription: a11y,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const base = Number((params as { base?: number }).base ?? 1);
    const decodeMode = Boolean((params as { decodeMode?: boolean }).decodeMode);
    let b = 0.2;
    if (decodeMode) b += 0.3;
    if (base >= 3) b += 0.1;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `conditional-coding:base=${params.base}:decodeMode=${params.decodeMode}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(numberCodingGenerator);
registerGenerator(conditionalCodingGenerator);
