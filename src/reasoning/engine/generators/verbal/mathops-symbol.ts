// ============================================================================
// Verbal Mathematical Operations — Symbol Substitution (SSC pattern).
// ----------------------------------------------------------------------------
// Expression: "10 @ 5 # 2" where @=+, #=×. Apply BODMAS after substitution.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const SYMBOLS = ["@", "#", "$", "%", "&", "^", "!", "~"];

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

function evaluateExpression(expr: string): number {
  // Safe evaluation - only handles + - * / with proper precedence
  // Convert to tokens
  const tokens = expr.match(/\d+|[+\-*/()]/g) || [];
  
  // Shunting yard to RPN
  const output: (number | string)[] = [];
  const ops: string[] = [];
  const prec: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2 };
  
  for (const t of tokens) {
    if (/^\d+$/.test(t)) output.push(Number(t));
    else if (t === "(") ops.push(t);
    else if (t === ")") {
      while (ops.length && ops[ops.length - 1] !== "(") output.push(ops.pop()!);
      ops.pop();
    } else {
      while (ops.length && ops[ops.length - 1] !== "(" && prec[ops[ops.length - 1]] >= prec[t]) {
        output.push(ops.pop()!);
      }
      ops.push(t);
    }
  }
  while (ops.length) output.push(ops.pop()!);
  
  // Evaluate RPN
  const stack: number[] = [];
  for (const t of output) {
    if (typeof t === "number") stack.push(t);
    else {
      const b = stack.pop()!, a = stack.pop()!;
      switch (t) {
        case "+": stack.push(a + b); break;
        case "-": stack.push(a - b); break;
        case "*": stack.push(a * b); break;
        case "/": stack.push(Math.floor(a / b)); break;
      }
    }
  }
  return stack[0];
}

function generateSymbolSub(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  expression: string;
  answer: number;
  question: string;
  trace: Step[];
} {
  const numOps = rng.int(2, 4);
  const symbols = rng.sample(SYMBOLS, numOps);
  const mapping: Record<string, string> = {};
  
  for (const sym of symbols) {
    mapping[sym] = rng.pick(["+", "-", "*", "/"]);
  }

  // Build expression
  const nums = Array.from({ length: numOps + 1 }, () => rng.int(1, 20));
  let expr = String(nums[0]);
  for (let i = 0; i < numOps; i++) {
    expr += ` ${symbols[i]} ${nums[i + 1]}`;
  }

  // Substitute and evaluate
  let substituted = expr;
  for (const [sym, op] of Object.entries(mapping)) {
    substituted = substituted.split(sym).join(` ${op} `);
  }
  substituted = substituted.replace(/\s+/g, " ").trim();

  const answer = evaluateExpression(substituted);
  const mappingStr = Object.entries(mapping).map(([k, v]) => `${k}=${v}`).join(", ");

  const question = `If ${mappingStr}, then ${expr} = ?`;
  const trace: Step[] = [
    { text: `Substitute symbols: ${substituted}` },
    { text: `Apply BODMAS: ${answer}` },
  ];

  return {
    params: { expression: expr, mapping, substituted },
    expression: expr,
    answer,
    question,
    trace,
  };
}

export const symbolSubstitutionGenerator: Generator = {
  id: "v.mathops.symbol_sub",
  topic: "Mathematical Operations",
  subtopic: "Symbol Substitution",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, expression, answer, question, trace } = generateSymbolSub(rng);

    const distractors = numericDistractors(rng, answer, 3, [
      { value: answer + 1, misconception: "Off by one" },
      { value: answer - 1, misconception: "Off by one" },
      { value: answer * 2, misconception: "Ignored precedence (evaluated left to right)" },
      { value: answer + 10, misconception: "Wrong operator precedence" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);
    const difficulty = this.predictDifficulty(params);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < 0.3 ? "EASY" : difficulty < 1 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 60,
      learningObjective: "Substitute symbols with arithmetic operators and evaluate using BODMAS/PEMDAS precedence rules.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "First replace all symbols. Then apply BODMAS: brackets, orders, division/multiplication (left to right), addition/subtraction (left to right).",
      alternativeMethod: "Evaluate step by step. Write intermediate results below each operator.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Symbol substitution. Expression: ${expression}. Mapping: ${Object.entries(params.mapping as Record<string, string>).map(([k, v]) => `${k}=${v}`).join(", ")}.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { expression: string; mapping: Record<string, string> };
    let b = -0.2;
    b += Object.keys(p.mapping).length * 0.15;
    if (Object.values(p.mapping).includes("*") || Object.values(p.mapping).includes("/")) b += 0.3;
    return Math.max(-0.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { mapping: Record<string, string> };
      const ops = Object.values(p.mapping).sort().join("");
      return `mathops:symbol_sub:ops=${ops}:len=${Object.keys(p.mapping).length}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(symbolSubstitutionGenerator);