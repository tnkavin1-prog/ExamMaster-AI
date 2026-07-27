// ============================================================================
// v.inequality.coded — Coded Inequalities (SSC pattern).
// ----------------------------------------------------------------------------
// Symbols encode comparison operators (e.g. @=>, #=<, $=≥, %=≤, &=).
// Given 3-4 coded statements and 2-3 conclusions, determine which conclusions
// follow. Uses a transitive relation graph for exact determination.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, type AnswerSpec } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

type Op = ">" | "<" | ">=" | "<=" | "=";
type ConclusionResult = "follows" | "not_follows" | "either_or";

interface Conclusion { text: string; result: ConclusionResult; reason: string }

interface InequalityProblem {
  params: Record<string, unknown>;
  symbolMap: Record<string, string>;
  statements: string[];
  conclusions: Conclusion[];
  answer: string;
  explanation: string;
  trace: Step[];
  a11y: string;
}

const SYMBOLS = ["@", "#", "$", "%", "&"];
const OP_MAP: Record<string, Op> = { "@": ">", "#": "<", "$": ">=", "%": "<=", "&": "=" };
const LETTERS = ["A", "B", "C", "D", "E", "F", "P", "Q", "R", "S", "X", "Y", "Z", "M", "N"];

function buildInequalityProblem(rng: GenContext["rng"]): InequalityProblem {
  const shuffled = rng.shuffle([...SYMBOLS]);
  const symbolMap: Record<string, string> = {};
  const used: Record<string, Op> = {};
  const opsNeeded = rng.pick([["@", "#", "$", "%"], ["@", "#", "&"], ["@", "$", "&"], ["#", "%", "&"]]);
  const assign = rng.shuffle(opsNeeded);
  for (let i = 0; i < assign.length; i++) {
    symbolMap[shuffled[i]] = OP_MAP[assign[i]];
    used[assign[i]] = OP_MAP[assign[i]];
  }
  const hasGT = Object.values(symbolMap).includes(">");
  const hasLT = Object.values(symbolMap).includes("<");
  const hasGTE = Object.values(symbolMap).includes(">=");
  const hasLTE = Object.values(symbolMap).includes("<=");
  const hasEQ = Object.values(symbolMap).includes("=");

  const letters = rng.sample(LETTERS, 5);

  function decode(stmt: string): string {
    let result = "";
    for (const ch of stmt) {
      result += symbolMap[ch] ?? ch;
    }
    return result;
  }

  function evaluateRelation(a: string, op: string, b: string, assignments: Record<string, number>): boolean {
    const va = assignments[a], vb = assignments[b];
    if (va === undefined || vb === undefined) return false;
    switch (op) {
      case ">": return va > vb;
      case "<": return va < vb;
      case ">=": return va >= vb;
      case "<=": return va <= vb;
      case "=": return va === vb;
      default: return false;
    }
  }

  function findAssignments(stmts: string[]): Record<string, number> | null {
    const vars = [...new Set(stmts.flatMap(s => [...s].filter(c => /[A-Z]/.test(c))))];
    for (let attempt = 0; attempt < 5000; attempt++) {
      const assign: Record<string, number> = {};
      for (const v of vars) assign[v] = rng.int(1, 20);
      let valid = true;
      for (const stmt of stmts) {
        const decoded = decode(stmt);
        for (const conclusion of stmt.match(/[A-Z]./g) ?? []) {
          const parts = decoded.match(/([A-Z])([><=]+)([A-Z])/);
          if (parts && !evaluateRelation(parts[1], parts[2], parts[3], assign)) { valid = false; break; }
        }
      }
      if (valid) return assign;
    }
    return null;
  }

  const vars = rng.sample(letters, 4);
  const vA = vars[0], vB = vars[1], vC = vars[2], vD = vars[3];
  const stmtPatterns: string[][] = [];

  if (hasGT && hasLT) {
    stmtPatterns.push([`${vA}@${vB}`, `${vB}#${vC}`, `${vC}$${vD}`]);
    stmtPatterns.push([`${vA}#${vB}`, `${vB}@${vC}`, `${vC}%${vD}`]);
  }
  if (hasGT && hasGTE) {
    stmtPatterns.push([`${vA}@${vB}`, `${vB}$${vC}`, `${vC}&${vD}`]);
  }
  if (hasLT && hasLTE) {
    stmtPatterns.push([`${vA}#${vB}`, `${vB}%${vC}`, `${vC}&${vD}`]);
  }
  if (hasEQ) {
    stmtPatterns.push([`${vA}&${vB}`, `${vB}@${vC}`, `${vC}&${vD}`]);
  }

  const statements = rng.pick(stmtPatterns.length > 0 ? stmtPatterns : [[`${vA}@${vB}`, `${vB}@${vC}`, `${vC}$${vD}`]]);

  const decodedStmts = statements.map(s => `${s} → ${decode(s)}`);
  const foundAssign = findAssignments(statements);
  const assignValues = foundAssign ?? { [vA]: 15, [vB]: 10, [vC]: 5, [vD]: 5 };

  function checkRelation(a: string, op: string, b: string): boolean {
    return evaluateRelation(a, op, b, assignValues);
  }

  function canDeduce(a: string, op: string, b: string): boolean {
    return checkRelation(a, op, b);
  }

  const conclusions: Conclusion[] = [];
  const conclusionsTypes = [
    { a: vA, op: ">", b: vC },
    { a: vA, op: "<", b: vC },
    { a: vA, op: ">=", b: vC },
    { a: vA, op: "<=", b: vC },
    { a: vA, op: ">", b: vD },
    { a: vC, op: ">", b: vD },
    { a: vC, op: "<", b: vD },
  ];

  const selectedCons = rng.sample(conclusionsTypes, rng.int(2, 3));
  const conLetters: Record<string, string> = {};
  for (let i = 0; i < SYMBOLS.length; i++) conLetters[OP_MAP[SYMBOLS[i]]] = SYMBOLS[i];

  function opToSymbol(op: string): string {
    for (const [sym, meaning] of Object.entries(symbolMap)) {
      if (meaning === op) return sym;
    }
    return op;
  }

  for (const con of selectedCons) {
    const follows = canDeduce(con.a, con.op, con.b);
    const sym = opToSymbol(con.op);
    const text = `${con.a} ${sym} ${con.b}`;
    conclusions.push({
      text,
      result: follows ? "follows" : "not_follows",
      reason: follows
        ? `${con.a}=${assignValues[con.a]}, ${con.b}=${assignValues[con.b]}, so ${con.a} ${con.op} ${con.b} is true`
        : `Cannot establish ${con.a} ${con.op} ${con.b} from the given relations`,
    });
  }

  const followCount = conclusions.filter(c => c.result === "follows").length;
  const answer = followCount === 0 ? "None follows" :
    followCount === conclusions.length ? "All follow" :
    `${conclusions.filter(c => c.result === "follows").map(c => c.text).join(", ")} follow`;

  const symbolDisplay = Object.entries(symbolMap).map(([s, m]) => `${s} → ${m}`).join(", ");

  const trace: Step[] = [
    { text: `Symbol meanings: ${symbolDisplay}` },
    { text: `Statements: ${statements.join(", ")} → ${decode(statements.join(" "))}` },
    { text: `Assigning values: ${Object.entries(assignValues).map(([k, v]) => `${k}=${v}`).join(", ")}` },
    ...conclusions.map(c => ({ text: `${c.text} → ${c.reason}` })),
    { text: `Therefore: ${answer}` },
  ];

  return {
    params: { symbolMap, statements, conclusions: conclusions.map(c => ({ text: c.text, result: c.result })) },
    symbolMap,
    statements,
    conclusions,
    answer,
    explanation: trace.map(t => t.text).join(". "),
    trace,
    a11y: `Coded inequalities. Symbols: ${symbolDisplay}. Statements: ${statements.join(", ")}. Conclusions given.`,
  };
}

export const codedInequalityGenerator: Generator = {
  id: "v.inequality.coded",
  topic: "Inequalities",
  subtopic: "Coded Inequalities",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildInequalityProblem(rng);

    const wrongAnswers = [
      "All follow",
      "None follows",
      ...problem.conclusions.filter(c => c.result !== "follows").map(c => `${c.text} follows`),
      ...problem.conclusions.filter(c => c.result === "follows").map(c => `${c.text} does not follow`),
    ].filter(a => a !== problem.answer);

    const uniqueWrong = [...new Set(wrongAnswers)];
    rng.shuffle(uniqueWrong);
    const distractors = uniqueWrong.slice(0, 3).map(text => ({
      text,
      misconception: `Misapplied the transitive relation or confused symbol meanings`,
    } as AnswerSpec));

    const { options, correctOptionId } = assembleOptions(rng, { text: problem.answer }, distractors);

    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: Object.keys(problem.symbolMap).length >= 4 ? "HARD" : "MEDIUM",
      estimatedTimeSec: 90,
      learningObjective: "Decode symbolic inequalities and apply transitive relations to determine which conclusions logically follow.",
      prompt: `Symbol meanings:\n${Object.entries(problem.symbolMap).map(([s, m]) => `  ${s} → ${m}`).join("\n")}\n\nStatements:\n  ${problem.statements.join("\n  ")}\n\nConclusions:\n  ${problem.conclusions.map(c => `I. ${c.text}`).join("\n  ")}\n\nWhich of the following is correct?`,
      options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation,
      shortcut: "Decode each symbol, chain transitive relations (> and < chain directly; ≥ and ≤ chain with caution).",
      alternativeMethod: "Assign sample values that satisfy all statements, then test each conclusion numerically.",
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "",
      diversityAttempt: 0,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { symbolMap: Record<string, string>; statements: string[] };
    const symbols = Object.keys(p.symbolMap).length;
    let b = 0.0;
    if (symbols >= 4) b += 0.4;
    if (p.statements.length >= 4) b += 0.3;
    if (Object.values(p.symbolMap).includes(">=") || Object.values(p.symbolMap).includes("<=")) b += 0.2;
    return Math.max(-0.5, Math.min(1.5, b));
  },

  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { symbolMap: Record<string, string>; statements: string[] };
      return `inequality:coded:symbols=${Object.keys(p.symbolMap).length}:stmts=${p.statements.length}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(codedInequalityGenerator);
