// ============================================================================
// Verbal coding (variations) — symbol coding, word substitution, and
// matching / deductive ("Chinese") coding.
// ----------------------------------------------------------------------------
// Three additional coding-decoding families beyond the existing
// v.coding.letter-shift / v.coding.number / v.coding.conditional generators.
// Every instance is generated FROM a fully deterministic, re-derivable spec, so
// the answer is computed exactly and can be re-verified by replaying the same
// map. Distractors encode the classic near-miss errors real candidates make.
//
// HARD RULE: the ONLY source of randomness is ctx.rng (never Math.random/Date).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "IBPS PO", "CPRI", "State PSC"];

// Words used across the symbol generator (letters only, distinct letters not required).
const SYMBOL_WORDS = ["TIGER", "PLANT", "HORSE", "BRAVE", "LIGHT", "STONE", "CRANE", "FROST", "GRACE", "DRIVE", "SPARK", "GLOBE", "CHARM", "PRIDE"];

// A pool of at least 26 distinct printable symbols to map the alphabet onto.
const SYMBOL_POOL = ["@", "#", "$", "%", "&", "*", "+", "=", "?", "!", "~", "^", "<", ">", "/", "\\", "|", ":", ";", "-", "_", ".", ",", "(", ")", "[", "]", "{", "}"];

// ---------------------------------------------------------------------------
// 1. Symbol Coding — each letter maps to a distinct symbol.
//    Build a bijection A..Z -> symbol (shuffled), show one word + its coded
//    form as the example, then ask to encode or decode another word.
// ---------------------------------------------------------------------------

/** Encode a word into its symbol code (space-joined) using letter->symbol map. */
function encodeSymbol(word: string, map: Record<string, string>): string {
  return word
    .split("")
    .map((ch) => map[ch])
    .join(" ");
}

export const symbolCodingGenerator: Generator = {
  id: "v.coding.symbol",
  topic: "Coding-Decoding",
  subtopic: "Symbol Coding",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // Build the letter -> symbol bijection deterministically.
    const symbols = rng.shuffle(SYMBOL_POOL).slice(0, 26);
    const letterToSymbol: Record<string, string> = {};
    const symbolToLetter: Record<string, string> = {};
    for (let i = 0; i < 26; i++) {
      const letter = String.fromCharCode("A".charCodeAt(0) + i);
      letterToSymbol[letter] = symbols[i];
      symbolToLetter[symbols[i]] = letter;
    }

    const [sample, target] = rng.sample(SYMBOL_WORDS, 2);
    const sampleCode = encodeSymbol(sample, letterToSymbol);
    const decodeMode = rng.bool();

    // The coded form of the target is always used (as the prompt in decode mode,
    // or as the answer in encode mode).
    const targetCode = encodeSymbol(target, letterToSymbol);

    let promptText: string;
    let answer: string;
    let shownProblem: string;
    let learningObjective: string;
    let a11y: string;
    let candidates: Array<{ value: string; misconception: string }>;

    if (!decodeMode) {
      // ENCODE: given target word, produce its symbol code.
      answer = targetCode;
      shownProblem = target;
      promptText = `In a certain code, "${sample}" is written as "${sampleCode}". Using the same letter-to-symbol map, how is "${target}" written?`;
      learningObjective = "Infer a letter-to-symbol code from an example and encode a new word.";
      a11y = `Symbol coding question. The word "${sample}" is coded as the symbols "${sampleCode}". Encode "${target}" using the same map.`;

      // Distractor: swap two adjacent symbols in the correct code.
      const parts = answer.split(" ");
      const swapped = parts.slice();
      if (swapped.length >= 2) {
        const i = rng.int(0, swapped.length - 2);
        [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
      }
      const swapTwo = swapped.join(" ");

      // Distractor: encode a word with one plaintext letter changed (wrong letter).
      const wl = target.split("");
      const badIdx = rng.int(0, wl.length - 1);
      const orig = wl[badIdx];
      // Shift to a different letter deterministically.
      const repl = String.fromCharCode("A".charCodeAt(0) + ((orig.charCodeAt(0) - "A".charCodeAt(0) + 1) % 26));
      wl[badIdx] = repl;
      const wrongLetter = encodeSymbol(wl.join(""), letterToSymbol);

      // Distractor: reversed code.
      const reversed = answer.split(" ").reverse().join(" ");

      // Distractor: use a neighbouring symbol for the first letter (map+1).
      const neighbourParts = target.split("").map((ch, i) => {
        if (i !== 0) return letterToSymbol[ch];
        const nextLetter = String.fromCharCode("A".charCodeAt(0) + ((ch.charCodeAt(0) - "A".charCodeAt(0) + 1) % 26));
        return letterToSymbol[nextLetter];
      });
      const neighbour = neighbourParts.join(" ");

      candidates = [
        { value: swapTwo, misconception: "Swapped two adjacent symbols in the code" },
        { value: wrongLetter, misconception: "Encoded the wrong letter in one position" },
        { value: reversed, misconception: "Wrote the symbols in reverse order" },
        { value: neighbour, misconception: "Used a neighbouring letter's symbol" },
      ];
    } else {
      // DECODE: given the target's symbol code, recover the plaintext word.
      answer = target;
      shownProblem = targetCode;
      promptText = `In a certain code, "${sample}" is written as "${sampleCode}". Using the same letter-to-symbol map, which word is written as "${targetCode}"?`;
      learningObjective = "Infer a letter-to-symbol code from an example and decode a symbol string.";
      a11y = `Symbol decoding question. The word "${sample}" is coded as the symbols "${sampleCode}". Decode the symbols "${targetCode}" using the same map.`;

      // Distractor: swap two adjacent letters in the answer word.
      const letters = answer.split("");
      const sw = letters.slice();
      if (sw.length >= 2) {
        const i = rng.int(0, sw.length - 2);
        [sw[i], sw[i + 1]] = [sw[i + 1], sw[i]];
      }
      const swapTwoLetters = sw.join("");

      // Distractor: one letter wrong (decode one symbol to a neighbouring letter).
      const dl = answer.split("");
      const bi = rng.int(0, dl.length - 1);
      dl[bi] = String.fromCharCode("A".charCodeAt(0) + ((dl[bi].charCodeAt(0) - "A".charCodeAt(0) + 1) % 26));
      const wrongOneLetter = dl.join("");

      // Distractor: reversed word.
      const reversedWord = answer.split("").reverse().join("");

      // Distractor: another word from the list (different from answer).
      const otherWord = SYMBOL_WORDS.find((w) => w !== answer && w !== sample && w.length === answer.length) ?? SYMBOL_WORDS.find((w) => w !== answer && w !== sample)!;

      candidates = [
        { value: swapTwoLetters, misconception: "Swapped two adjacent letters when decoding" },
        { value: wrongOneLetter, misconception: "Decoded one symbol to the wrong letter" },
        { value: reversedWord, misconception: "Read the symbols in reverse order" },
        { value: otherWord, misconception: "Confused it with another word of similar shape" },
      ];
    }

    // VERIFY: re-derive the answer by replaying the deterministic map.
    const check = decodeMode ? targetCode.split(" ").map((s) => symbolToLetter[s]).join("") : encodeSymbol(target, letterToSymbol);
    if (check !== answer) {
      throw new Error(`v.coding.symbol: answer not re-derivable (${check} !== ${answer})`);
    }

    const distractors = stringDistractors(rng, answer, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const firstLetter = target[0];
    const trace: Step[] = [
      { text: `From the example, "${sample}" → "${sampleCode}". Line up each letter with its symbol to recover the letter-to-symbol map (for instance "${firstLetter}" ↔ "${letterToSymbol[firstLetter]}").` },
      {
        text: decodeMode
          ? `To decode "${shownProblem}", replace each symbol with the letter it stands for using that same map.`
          : `To encode "${shownProblem}", replace each letter with its symbol using that same map.`,
      },
      { text: `Doing this throughout gives "${answer}".` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { sample, sampleCode, target, targetCode, decodeMode, answer },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ decodeMode, len: target.length }),
      level: decodeMode ? "MEDIUM" : "EASY",
      estimatedTimeSec: 50,
      learningObjective,
      prompt: promptText,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Each letter has a fixed symbol. From "${sample}" → "${sampleCode}" you can read off the whole letter-to-symbol map, then ${decodeMode ? "decode" : "encode"} to get "${answer}".`,
      shortcut: `Build the map only for the letters you actually need — match each letter of the example word to the symbol in the same position, then apply it.`,
      alternativeMethod: `Write the example word above its code so each letter sits over its symbol; use that as a lookup table for the new word.`,
      structuralHash: structuralHash({ g: this.id, target, decodeMode, answer }),
      a11yDescription: a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature({ sample, sampleCode, target, targetCode, decodeMode, answer } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const decodeMode = Boolean((params as { decodeMode?: boolean }).decodeMode);
    const len = Number((params as { len?: number }).len ?? 5);
    let b = -0.2;
    if (decodeMode) b += 0.3;
    if (len >= 6) b += 0.1;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `coding:symbol:decodeMode=${params.decodeMode}:target=${params.target}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 2. Word Substitution — a chain of "'X' means 'Y'" mappings.
//    Build distinct words w0..wn with the rule: the word wi is USED FOR the
//    concept w(i+1). Ask a question whose answer is exactly one substituted
//    word (a single lookup), provable by following the map.
// ---------------------------------------------------------------------------

const SUBST_WORDS = ["sky", "blue", "water", "red", "rose", "green", "grass", "white", "milk", "cloud", "black", "night", "sun", "moon", "star"];

export const wordSubstitutionGenerator: Generator = {
  id: "v.coding.substitution",
  topic: "Coding-Decoding",
  subtopic: "Word Substitution",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // Chain length 4..6 distinct words. Mapping: chain[i] means chain[i+1].
    const n = rng.int(4, 6);
    const chain = rng.sample(SUBST_WORDS, n);

    // Human-readable list of the mappings.
    const mappingPairs = chain.slice(0, n - 1).map((w, i) => ({ from: w, to: chain[i + 1] }));
    const mappingText = mappingPairs.map((m) => `'${m.from}' means '${m.to}'`).join(", ");

    // Choose a mapping index k (0..n-2) and a question direction.
    const k = rng.int(0, mappingPairs.length - 1);
    const from = mappingPairs[k].from; // wi
    const to = mappingPairs[k].to; // w(i+1)
    const forward = rng.bool();

    let promptText: string;
    let answer: string;
    let learningObjective: string;
    let a11y: string;

    if (forward) {
      // "What does 'from' mean?" -> answer is `to` (the substituted word).
      answer = to;
      promptText = `If ${mappingText}, then what does '${from}' mean?`;
      learningObjective = "Follow a chain of word substitutions to find what a given word stands for.";
      a11y = `Word substitution question. Given the mappings ${mappingText}. Find what '${from}' means.`;
    } else {
      // "Which word is used to denote 'to'?" -> answer is `from`.
      answer = from;
      promptText = `If ${mappingText}, then which word is used to denote '${to}'?`;
      learningObjective = "Follow a chain of word substitutions to find which word denotes a given concept.";
      a11y = `Word substitution question. Given the mappings ${mappingText}. Find which word is used to denote '${to}'.`;
    }

    // VERIFY: the answer is exactly one substituted word, resolvable by lookup.
    const forwardMap = new Map(mappingPairs.map((m) => [m.from, m.to]));
    const backwardMap = new Map(mappingPairs.map((m) => [m.to, m.from]));
    const check = forward ? forwardMap.get(from) : backwardMap.get(to);
    if (check !== answer) {
      throw new Error(`v.coding.substitution: answer not re-derivable (${check} !== ${answer})`);
    }

    // Distractors: adjacent words in the chain + the queried word itself.
    const idx = chain.indexOf(answer);
    const prevW = idx > 0 ? chain[idx - 1] : null;
    const nextW = idx < chain.length - 1 ? chain[idx + 1] : null;
    const queried = forward ? from : to;
    const candidates: Array<{ value: string; misconception: string }> = [];
    if (prevW && prevW !== answer) candidates.push({ value: prevW, misconception: "Picked the word one step earlier in the chain" });
    if (nextW && nextW !== answer) candidates.push({ value: nextW, misconception: "Picked the word one step later in the chain" });
    if (queried !== answer) candidates.push({ value: queried, misconception: "Returned the word that was asked about instead of following the substitution" });
    // Pad with other chain words so we always have >= 3 distinct distractors.
    for (const w of chain) candidates.push({ value: w, misconception: "Another word from the substitution chain" });

    const distractors = stringDistractors(rng, answer, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const trace: Step[] = [
      { text: `Treat each rule as a substitution: the word on the left is USED FOR whatever the word on the right names.` },
      {
        text: forward
          ? `Look up '${from}' on the left of a rule; the rule "'${from}' means '${to}'" tells you it stands for '${to}'.`
          : `Find the rule whose right-hand side is '${to}': that rule is "'${from}' means '${to}'", so '${from}' is the word used for it.`,
      },
      { text: `Therefore the answer is '${answer}'.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { chain, mappingText, k, forward, from, to, answer },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ n, forward }),
      level: n >= 6 || !forward ? "MEDIUM" : "EASY",
      estimatedTimeSec: 45,
      learningObjective,
      prompt: promptText,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Each rule "'X' means 'Y'" says X is used for Y. ${forward ? `Since "'${from}' means '${to}'", '${from}' stands for '${to}'.` : `Since "'${from}' means '${to}'", the word used for '${to}' is '${from}'.`} So the answer is '${answer}'.`,
      shortcut: `Scan the rules for the exact word in the question — read that one rule ${forward ? "left to right" : "right to left"} to get the answer; ignore the rest.`,
      alternativeMethod: `Draw arrows word → meaning for every rule, then simply follow the single arrow that touches the word in the question.`,
      structuralHash: structuralHash({ g: this.id, chain, k, forward, answer }),
      a11yDescription: a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature({ chain, mappingText, k, forward, from, to, answer } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const n = Number((params as { n?: number }).n ?? 4);
    const forward = Boolean((params as { forward?: boolean }).forward);
    let b = -0.4;
    if (!forward) b += 0.3;
    if (n >= 6) b += 0.2;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `coding:substitution:forward=${params.forward}:k=${params.k}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 3. Matching / Deductive Coding ("Chinese coding").
//    Three coded statements map code-words to real words; the solver deduces a
//    specific word's code by INTERSECTION. Construct so the overlap uniquely
//    pins the asked word's code, then verify uniqueness.
// ---------------------------------------------------------------------------

const REAL_WORDS = ["she", "is", "honest", "good", "boy", "clever", "he", "very", "tall", "girl", "kind", "smart"];
const CODE_TOKENS = ["pit", "dar", "li", "tok", "nel", "sim", "ral", "bek", "mup", "vol", "zan", "kip"];

export const matchingCodingGenerator: Generator = {
  id: "v.coding.matching",
  topic: "Coding-Decoding",
  subtopic: "Matching / Deductive Coding",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // Choose a pool of 6 real words and a bijection real -> code from the tokens.
    const reals = rng.sample(REAL_WORDS, 6);
    const codes = rng.sample(CODE_TOKENS, 6);
    const realToCode = new Map<string, string>();
    for (let i = 0; i < 6; i++) realToCode.set(reals[i], codes[i]);
    const code = (w: string): string => realToCode.get(w)!;

    // The asked word T is reals[0]. Build phrase1 and phrase2 that BOTH contain
    // T and whose real-word sets intersect ONLY in T -> the intersection of
    // their code-sets is exactly {code(T)}, uniquely determining it.
    const T = reals[0];
    const others = reals.slice(1); // 5 distinct words, none is T
    // phrase1: T + two words from others[0..1]; phrase2: T + two words from others[2..3].
    const phrase1Reals = [T, others[0], others[1]];
    const phrase2Reals = [T, others[2], others[3]];
    // phrase3: a consistency phrase NOT containing T (uses others[1], others[4], others[3]).
    const phrase3Reals = [others[1], others[4], others[3]];

    // Coded phrases: code tokens presented in scrambled order (codes are unordered).
    const toCoded = (ws: string[]): string[] => rng.shuffle(ws.map(code));
    const phrase1Codes = toCoded(phrase1Reals);
    const phrase2Codes = toCoded(phrase2Reals);
    const phrase3Codes = toCoded(phrase3Reals);
    // Real-word side is also presented scrambled (its own independent order).
    const phrase1Real = rng.shuffle(phrase1Reals);
    const phrase2Real = rng.shuffle(phrase2Reals);
    const phrase3Real = rng.shuffle(phrase3Reals);

    const answer = code(T);

    const phrases = [
      { codes: phrase1Codes, reals: phrase1Real, realSet: phrase1Reals },
      { codes: phrase2Codes, reals: phrase2Real, realSet: phrase2Reals },
      { codes: phrase3Codes, reals: phrase3Real, realSet: phrase3Reals },
    ];

    // VERIFY: deduce the code of T purely from the given (codeSet, realSet)
    // phrases and confirm it is uniquely determined and equals `answer`.
    // Method: among phrases containing T, intersect their code-sets; then remove
    // any code token that also appears in a phrase NOT containing T. If exactly
    // one token remains, it is code(T).
    const withT = phrases.filter((p) => p.realSet.includes(T));
    const withoutT = phrases.filter((p) => !p.realSet.includes(T));
    let candidateCodes: Set<string> | null = null;
    for (const p of withT) {
      const cs: Set<string> = new Set<string>(p.codes);
      if (candidateCodes === null) {
        candidateCodes = cs;
      } else {
        const prev: Set<string> = candidateCodes;
        candidateCodes = new Set<string>([...prev].filter((c) => cs.has(c)));
      }
    }
    if (candidateCodes === null) throw new Error("v.coding.matching: no phrase contains the asked word");
    for (const p of withoutT) {
      for (const c of p.codes) candidateCodes.delete(c);
    }
    if (candidateCodes.size !== 1) {
      throw new Error(`v.coding.matching: code not uniquely determined (candidates=${[...candidateCodes].join(",")})`);
    }
    const deduced = [...candidateCodes][0];
    if (deduced !== answer) {
      throw new Error(`v.coding.matching: deduced code ${deduced} != answer ${answer}`);
    }

    // Distractors: other code tokens (distinct from the correct one).
    const otherCodes = codes.filter((c) => c !== answer);
    const candidates = rng.shuffle(otherCodes).map((c, i) => ({ value: c, misconception: `Another code-word from the statements (does not survive the intersection) — distractor ${i + 1}` }));
    const distractors = stringDistractors(rng, answer, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const stmtText = phrases.map((p) => `"${p.codes.join(" ")}" = "${p.reals.join(" ")}"`).join("; ");

    const trace: Step[] = [
      { text: `Each statement pairs a set of code-words with a set of real words (both sides are unordered), and each code-word stands for exactly one real word.` },
      { text: `The word "${T}" appears in the first two statements. The code-word for "${T}" must therefore be common to BOTH of their code sets: "${phrase1Codes.join(" ")}" and "${phrase2Codes.join(" ")}".` },
      { text: `Their only shared code-word is "${answer}" (and it does not appear in the statement that lacks "${T}"), so "${answer}" must mean "${T}".` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { stmtText, phrases: phrases.map((p) => ({ codes: p.codes, reals: p.reals })), askedWord: T, answer },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({}),
      level: "MEDIUM",
      estimatedTimeSec: 70,
      learningObjective: "Deduce a single code-word's meaning by intersecting overlapping coded statements.",
      prompt: `In a certain code language: ${stmtText}. Which code-word means "${T}"?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `"${T}" is common to the statements "${phrase1Codes.join(" ")}" and "${phrase2Codes.join(" ")}". The only code-word shared by both — and absent from the statement that does not mention "${T}" — is "${answer}", so it means "${T}".`,
      shortcut: `Pick the real word you want, take the two statements that both contain it, and find the single code-word common to both.`,
      alternativeMethod: `Cross out, statement by statement, every code-word that cannot map to the target; the lone survivor is its code.`,
      structuralHash: structuralHash({ g: this.id, askedWord: T, answer, sets: phrases.map((p) => [...p.realSet].sort()) }),
      a11yDescription: `Matching coding question. Coded statements: ${stmtText}. Determine which code-word means "${T}".`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ stmtText, phrases: phrases.map((p) => ({ codes: p.codes, reals: p.reals })), askedWord: T, answer } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(): number {
    return 0.7;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `coding:matching:askedWord=${params.askedWord}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(symbolCodingGenerator);
registerGenerator(wordSubstitutionGenerator);
registerGenerator(matchingCodingGenerator);
