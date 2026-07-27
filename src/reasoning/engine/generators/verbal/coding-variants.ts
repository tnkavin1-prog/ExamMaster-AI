// ============================================================================
// Verbal Coding Variants — Matrix & Substitution (SSC).
// ----------------------------------------------------------------------------
// Matrix: Each letter → (row, col) in a 5×5 or 6×6 grid.
// Substitution: Arbitrary letter→letter mapping (not shift-based).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const UPPER_NO_J = UPPER.replace("J", ""); // 25 letters for 5×5

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// ============================================================================
// Matrix Coding Generator
// ============================================================================

interface MatrixCodingParams {
  gridSize: 5 | 6;
  word: string;
  encoding: "row_col" | "col_row" | "diagonal" | "spiral";
  letters: string[]; // grid letters in row-major order
}

function generateMatrixCoding(rng: GenContext["rng"]): {
  params: MatrixCodingParams;
  word: string;
  encoded: string;
  question: string;
  trace: Step[];
} {
  const gridSize = rng.pick([5, 6] as const);
  const wordLength = rng.int(4, 6);
  
  // Build grid
  let letters: string[];
  if (gridSize === 5) {
    letters = rng.sample(UPPER_NO_J.split(""), 25);
  } else {
    const pool = [...UPPER.split(""), ..."0123456789".split("")];
    letters = rng.sample(pool, 36);
  }

  // Pick word from available letters
  const available = letters.filter(l => l !== " ");
  const word = rng.sample(available, wordLength).join("");

  // Encoding method
  const encoding = rng.pick(["row_col", "col_row", "diagonal", "spiral"] as const);
  
  // Build position map
  const posMap = new Map<string, [number, number]>();
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      const idx = i * gridSize + j;
      if (idx < letters.length) {
        posMap.set(letters[idx], [i + 1, j + 1]); // 1-indexed
      }
    }
  }

  // Encode
  let encoded = "";
  if (encoding === "row_col") {
    encoded = word.split("").map(ch => {
      const [r, c] = posMap.get(ch) || [0, 0];
      return `${r}${c}`;
    }).join("");
  } else if (encoding === "col_row") {
    encoded = word.split("").map(ch => {
      const [r, c] = posMap.get(ch) || [0, 0];
      return `${c}${r}`;
    }).join("");
  } else if (encoding === "diagonal") {
    // Diagonal traversal: each letter → sum of coords (or diagonal index)
    encoded = word.split("").map(ch => {
      const [r, c] = posMap.get(ch) || [0, 0];
      return String(r + c - 1); // diagonal index (1-indexed)
    }).join("");
  } else { // spiral
    // Spiral order index
    const spiralOrder = getSpiralOrder(gridSize);
    encoded = word.split("").map(ch => {
      const [r, c] = posMap.get(ch) || [0, 0];
      const idx = spiralOrder.findIndex(([rr, cc]) => rr === r && cc === c);
      return String(idx + 1);
    }).join("");
  }

  const question = `In a ${gridSize}×${gridSize} matrix, letters are arranged as follows:\n${formatGrid(letters, gridSize)}\nIf "${word}" is coded using ${describeEncoding(encoding)}, what is the code?`;

  const trace: Step[] = [
    { text: `Build ${gridSize}×${gridSize} matrix with given letters (row-wise).` },
    { text: `Locate each letter of "${word}" in the matrix.` },
    { text: `Encoding method: ${describeEncoding(encoding)}.` },
    { text: `Codes: ${word.split("").map((ch, i) => `${ch}→${encoded.slice(i * (encoding === "diagonal" || encoding === "spiral" ? 1 : 2), (i + 1) * (encoding === "diagonal" || encoding === "spiral" ? 1 : 2))}`).join(", ")}` },
    { text: `Final code: ${encoded}` },
  ];

  return { params: { gridSize, word, encoding, letters }, word, encoded, question, trace };
}

function getSpiralOrder(n: number): [number, number][] {
  const order: [number, number][] = [];
  let top = 0, bottom = n - 1, left = 0, right = n - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) order.push([top, c]);
    top++;
    for (let r = top; r <= bottom; r++) order.push([r, right]);
    right--;
    if (top <= bottom) {
      for (let c = right; c >= left; c--) order.push([bottom, c]);
      bottom--;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r--) order.push([r, left]);
      left++;
    }
  }
  return order;
}

function formatGrid(letters: string[], n: number): string {
  let out = "";
  for (let i = 0; i < n; i++) {
    out += letters.slice(i * n, (i + 1) * n).join(" ") + "\n";
  }
  return out.trim();
}

function describeEncoding(e: string): string {
  switch (e) {
    case "row_col": return "row number followed by column number (e.g., A at (1,2) → 12)";
    case "col_row": return "column number followed by row number (e.g., A at (1,2) → 21)";
    case "diagonal": return "diagonal index (row + column - 1)";
    case "spiral": return "spiral order index starting from top-left";
    default: return e;
  }
}

export const matrixCodingGenerator: Generator = {
  id: "v.coding.matrix",
  topic: "Coding-Decoding",
  subtopic: "Matrix Coding",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, encoded, question, trace } = generateMatrixCoding(rng);

    const distractors = stringDistractors(rng, encoded, 3, [
      { value: encoded.split("").reverse().join(""), misconception: "Reversed code" },
      { value: encoded.split("").map(c => String(9 - Number(c))).join(""), misconception: "Complement digits" },
      { value: params.word, misconception: "Gave the word instead of code" },
      { value: encoded.slice(0, -1) + String((Number(encoded.slice(-1)) + 1) % 10), misconception: "Last digit off by one" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: encoded }, distractors);
    const difficulty = this.predictDifficulty(params as unknown as Record<string, unknown>);
    const logicSig = this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < 0 ? "EASY" : difficulty < 0.8 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 90,
      learningObjective: "Decode matrix coding where letters map to grid coordinates using row-col, col-row, diagonal, or spiral schemes.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Matrix: ${formatGrid(params.letters, params.gridSize)}. ${trace[trace.length - 1].text}`,
      shortcut: "Write row/col for each letter first. Row-col = 2 digits per letter. Col-row swaps them. Diagonal = row+col-1.",
      alternativeMethod: "Build the full coordinate table for all 25/36 letters, then look up each letter of the word.",
      structuralHash: computeStructuralHash(this.id, params as unknown as Record<string, unknown>, this.topic, this.subtopic, difficulty),
      a11yDescription: `Matrix coding. ${params.gridSize}×${params.gridSize} grid. Word: ${params.word}. Encoding: ${params.encoding}.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as MatrixCodingParams;
    let b = 0.2;
    if (p.gridSize === 6) b += 0.2;
    if (["diagonal", "spiral"].includes(p.encoding)) b += 0.4;
    return Math.max(-0.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as MatrixCodingParams;
      return `coding:matrix:size=${p.gridSize}:enc=${p.encoding}:len=${p.word.length}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Substitution Coding Generator
// ============================================================================

interface SubstitutionCodingParams {
  mapping: Record<string, string>; // letter -> substitute
  word: string;
  direction: "encode" | "decode";
}

function generateSubstitutionCoding(rng: GenContext["rng"]): {
  params: SubstitutionCodingParams;
  word: string;
  result: string;
  question: string;
  trace: Step[];
} {
  // Build random substitution mapping (no fixed shifts)
  const letters = UPPER.split("");
  const shuffled = rng.shuffle([...letters]);
  const mapping: Record<string, string> = {};
  for (let i = 0; i < 26; i++) {
    if (letters[i] !== shuffled[i]) {
      mapping[letters[i]] = shuffled[i];
    }
  }
  // Ensure all letters mapped
  for (const l of letters) {
    if (!mapping[l]) mapping[l] = rng.pick(letters.filter(x => x !== l));
  }

  const wordLength = rng.int(5, 7);
  const word = rng.sample(letters, wordLength).join("");
  const direction = rng.pick(["encode", "decode"] as const);

  let result = "";
  if (direction === "encode") {
    result = word.split("").map(ch => mapping[ch]).join("");
  } else {
    // For decode, create a word that when encoded gives the target
    const reverseMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(mapping)) reverseMap[v] = k;
    result = word.split("").map(ch => reverseMap[ch] || ch).join("");
  }

  const question = direction === "encode"
    ? `In a certain code language, the following substitution is used:\n${Object.entries(mapping).map(([k, v]) => `${k}→${v}`).join(", ")}\nHow will "${word}" be written in that code?`
    : `In a certain code language, "${word}" is written as "${result}".\nUsing the same substitution pattern (shown below), what is the original word?\n${Object.entries(mapping).map(([k, v]) => `${k}→${v}`).join(", ")}`;

  const trace: Step[] = [
    { text: `Substitution mapping: ${Object.entries(mapping).map(([k, v]) => `${k}→${v}`).join("; ")}` },
    { text: `Direction: ${direction}.` },
    { text: `Word: ${word}` },
    { text: `Result: ${result}` },
  ];

  return { params: { mapping, word, direction }, word, result, question, trace };
}

export const substitutionCodingGenerator: Generator = {
  id: "v.coding.substitution",
  topic: "Coding-Decoding",
  subtopic: "Substitution",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, result, question, trace } = generateSubstitutionCoding(rng);

    const distractors = stringDistractors(rng, result, 3, [
      { value: result.split("").reverse().join(""), misconception: "Reversed the code" },
      { value: params.word, misconception: "Gave original word instead of code" },
      { value: params.word.split("").map(c => String.fromCharCode(((c.charCodeAt(0) - 65 + 1) % 26) + 65)).join(""), misconception: "Used Caesar shift instead" },
      { value: result.slice(0, -1) + String.fromCharCode(((result.charCodeAt(result.length - 1) - 65 + 1) % 26) + 65), misconception: "Last letter shifted by 1" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: result }, distractors);
    const difficulty = this.predictDifficulty(params as unknown as Record<string, unknown>);
    const logicSig = this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < 0.3 ? "EASY" : difficulty < 1.0 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 80,
      learningObjective: "Decode substitution ciphers with arbitrary letter→letter mappings (non-shift based).",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Substitution: ${Object.entries(params.mapping).map(([k, v]) => `${k}→${v}`).join("; ")}. ${params.direction === "encode" ? `Encode "${params.word}"` : `Decode "${params.word}"`} → ${result}.`,
      shortcut: "Build a lookup table. Substitution is 1-to-1. No math — just direct replacement.",
      alternativeMethod: "Write alphabet in two rows: original and coded. Match letter by letter.",
      structuralHash: computeStructuralHash(this.id, params as unknown as Record<string, unknown>, this.topic, this.subtopic, difficulty),
      a11yDescription: `Substitution coding. ${params.direction === "encode" ? "Encode" : "Decode"} word: ${params.word}. Mapping provided.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as SubstitutionCodingParams;
    let b = 0.3;
    if (p.direction === "decode") b += 0.2;
    b += p.word.length * 0.05;
    return Math.max(-0.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as SubstitutionCodingParams;
      return `coding:substitution:dir=${p.direction}:len=${p.word.length}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// Register
registerGenerator(matrixCodingGenerator);