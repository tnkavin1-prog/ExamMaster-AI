// ============================================================================
// v.ds.two_stmt — Data Sufficiency, Two Statement.
// ----------------------------------------------------------------------------
// Presents a question followed by two statements. The solver determines whether
// each statement alone, together, or neither is sufficient to answer the
// question. Standard SSC options: A=I alone, B=II alone, C=both, D=each alone,
// E=neither. Back-constructed from a ground-truth value.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, type AnswerSpec } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

type DSAnswer = "A" | "B" | "C" | "D" | "E";
type DSType = "age" | "number" | "ratio" | "percentage" | "distance" | "work" | "average";

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

interface DSProblem {
  params: Record<string, unknown>;
  question: string;
  stmt1: string;
  stmt2: string;
  answer: DSAnswer;
  explanation: string;
  trace: Step[];
  a11y: string;
}

function buildDSProblem(rng: GenContext["rng"]): DSProblem {
  const types: DSType[] = ["age", "number", "ratio", "percentage", "distance", "work", "average"];
  const t = rng.pick(types);

  if (t === "age") {
    const a = rng.int(20, 60);
    const b = rng.int(5, 20);
    const answerMode = rng.int(0, 4);
    const [names] = [["X", "Y"]];
    if (answerMode === 0) {
      const stmt1 = `The sum of their ages is ${a + b} years.`;
      const stmt2 = `The difference of their ages is ${Math.abs(a - b)} years.`;
      return mk("age", `What are the present ages of ${names[0]} and ${names[1]}?`, stmt1, stmt2, "C",
        `From sum = ${a + b} and difference = ${Math.abs(a - b)}, solving gives ages ${a} and ${b}. Neither alone suffices.`,
        [`Sum alone gives infinite pairs.`, `Difference alone gives infinite pairs.`, `Together they form a unique pair: ages ${a} and ${b}.`]);
    }
    if (answerMode === 1) {
      const stmt1 = `${names[0]} is ${a - b} years old. Statement II gives the relation between them.`;
      const stmt2 = `${names[1]} is ${b} years younger than ${names[0]}.`;
      return mk("age", `What is ${names[1]}'s age?`, stmt1, stmt2, "C",
        `From I: ${names[0]} = ${a - b}. From II: ${names[1]} = ${names[0]} − ${b} = ${a - b} − ${b} = ${a - 2*b}. Neither alone suffices.`,
        [`I alone: ${names[0]} = ${a - b}, but ${names[1]} unknown.`, `II alone: only the relation, no absolute age.`, `Together: ${names[1]} = (${a - b}) − ${b} = ${a - 2*b}.`]);
    }
  }

  if (t === "number") {
    const n = rng.int(10, 99);
    const d1 = n % 10;
    const d2 = Math.floor(n / 10);
    const answerMode = rng.int(0, 3);
    if (answerMode === 0) {
      const stmt1 = `The sum of the digits is ${d1 + d2}.`;
      const stmt2 = `The difference of the digits is ${Math.abs(d1 - d2)}.`;
      return mk("number", `What is the two-digit number?`, stmt1, stmt2, "C",
        `From sum = ${d1 + d2} and difference = ${Math.abs(d1 - d2)}, digits are ${d2} and ${d1} → number = ${n}.`,
        [`Sum alone gives many pairs.`, `Difference alone gives many pairs.`, `Together they fix the digits uniquely.`]);
    }
    if (answerMode === 1) {
      const reversed = d1 * 10 + d2;
      const stmt1 = `The number is ${n}.`;
      const stmt2 = `The number reversed is ${reversed}.`;
      return mk("number", `What is the two-digit number?`, stmt1, stmt2, "D",
        `Each statement alone gives the number directly.`,
        [`I alone → ${n}`, `II alone → reversed = ${reversed}, so original = ${n}.`]);
    }
  }

  if (t === "ratio") {
    const p = rng.int(2, 8);
    const q = rng.int(2, 8);
    const k = rng.int(3, 9);
    const a = p * k;
    const b = q * k;
    const answerMode = rng.int(0, 2);
    if (answerMode === 0) {
      const stmt1 = `Their ages are in the ratio ${p}:${q}.`;
      const stmt2 = `The sum of their ages is ${a + b}.`;
      return mk("ratio", `What are the ages of A and B?`, stmt1, stmt2, "C",
        `Ratio ${p}:${q} gives A=${p}x, B=${q}x. Sum = ${p + q}x = ${a + b} → x=${k} → A=${a}, B=${b}.`,
        [`Ratio alone gives infinite multiples.`, `Sum alone gives infinite splits.`, `Together they fix the values.`]);
    }
  }

  if (t === "percentage") {
    const total = rng.int(200, 1000);
    const pct = rng.pick([10, 15, 20, 25, 30, 40, 50]);
    const part = Math.round(total * pct / 100);
    const answerMode = rng.int(0, 2);
    if (answerMode === 0) {
      const stmt1 = `The total is ${total}.`;
      const stmt2 = `${pct}% of the total is ${part}.`;
      return mk("percentage", `What is ${pct}% of the total?`, stmt1, stmt2, "D",
        `I gives ${pct}% of ${total} = ${part}. II directly gives ${part}.`,
        [`I alone: ${pct}% × ${total} = ${part}.`, `II alone directly says ${part}.`]);
    }
  }

  if (t === "distance") {
    const d = rng.pick([100, 120, 150, 200, 250, 300]);
    const s = rng.pick([20, 25, 30, 40, 50, 60]);
    const t2 = Math.round(d / s);
    const answerMode = rng.int(0, 2);
    if (answerMode === 0) {
      const stmt1 = `The distance is ${d} km.`;
      const stmt2 = `The speed is ${s} km/h.`;
      return mk("distance", `What is the time taken to cover the distance?`, stmt1, stmt2, "C",
        `Time = Distance / Speed = ${d} / ${s} = ${t2} hours. Neither alone suffices.`,
        [`I alone gives distance but no speed.`, `II alone gives speed but no distance.`, `Together: time = ${d}/${s} = ${t2}h.`]);
    }
  }

  if (t === "work") {
    const a = rng.int(6, 20);
    const b = rng.int(8, 24);
    const combined = Math.round((a * b) / (a + b));
    const answerMode = rng.int(0, 2);
    if (answerMode === 0) {
      const stmt1 = `A alone takes ${a} days.`;
      const stmt2 = `B alone takes ${b} days.`;
      return mk("work", `How many days will A and B take together?`, stmt1, stmt2, "C",
        `Together = 1/(1/${a} + 1/${b}) = 1/(${b + a}/${a * b}) = ${combined} days. Neither alone suffices.`,
        [`I alone: only A's rate.`, `II alone: only B's rate.`, `Together: combined rate = 1/${a} + 1/${b} = 1/${combined}.`]);
    }
  }

  if (t === "average") {
    const n = rng.int(4, 8);
    const sum = rng.int(100, 500);
    const avg = Math.round(sum / n);
    const answerMode = rng.int(0, 2);
    if (answerMode === 0) {
      const stmt1 = `There are ${n} numbers.`;
      const stmt2 = `The sum of the numbers is ${sum}.`;
      return mk("average", `What is the average of the numbers?`, stmt1, stmt2, "C",
        `Average = Sum / Count = ${sum}/${n} = ${avg}.`,
        [`I alone: only count.`, `II alone: only sum (needs count).`, `Together: avg = ${sum}/${n} = ${avg}.`]);
    }
  }

  return buildDSProblem(rng);

  function mk(type: string, q: string, s1: string, s2: string, ans: DSAnswer, expl: string, traceTexts: string[]): DSProblem {
    const label: Record<DSAnswer, string> = { A: "Statement I alone is sufficient", B: "Statement II alone is sufficient", C: "Both statements together are sufficient", D: "Each statement alone is sufficient", E: "Neither statement is sufficient" };
    return {
      params: { dsType: type, answerOption: ans, stmt1: s1, stmt2: s2 },
      question: q,
      stmt1: `I. ${s1}`,
      stmt2: `II. ${s2}`,
      answer: ans,
      explanation: expl,
      trace: traceTexts.map(t => ({ text: t })),
      a11y: `Data sufficiency: ${q} Statements: ${s1} ${s2} Choose: ${label[ans]}.`,
    };
  }
}

export const dsTwoStmtGenerator: Generator = {
  id: "v.ds.two_stmt",
  topic: "Data Sufficiency",
  subtopic: "Two Statements",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildDSProblem(rng);

    const labels: Record<DSAnswer, string> = {
      A: "Statement I alone is sufficient but II alone is not",
      B: "Statement II alone is sufficient but I alone is not",
      C: "Both statements together are sufficient but neither alone is",
      D: "Each statement alone is sufficient",
      E: "Statements I and II together are not sufficient",
    };

    const wrongAnswers: DSAnswer[] = ["A", "B", "C", "D", "E"].filter(a => a !== problem.answer) as DSAnswer[];
    const distractors = rng.sample(wrongAnswers, 3).map(a => ({
      text: labels[a],
      misconception: `Chose "${a}" (${labels[a].split(" but ")[0]}) which is incorrect for this problem`,
    } as AnswerSpec));

    const { options, correctOptionId } = assembleOptions(rng, { text: labels[problem.answer] }, distractors);

    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: "MEDIUM",
      estimatedTimeSec: 90,
      learningObjective: "Determine whether given statements provide sufficient data to answer a quantitative question.",
      prompt: `Question: ${problem.question}\n\n${problem.stmt1}\n${problem.stmt2}\n\nChoose the correct option:`,
      options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation,
      shortcut: "Check each statement alone first. If neither alone suffices, check them together.",
      alternativeMethod: "For each statement, ask: can I compute the answer with ONLY this information? If yes for both → D, if yes for exactly one → A or B, if neither → try combining.",
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "",
      diversityAttempt: 0,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { dsType: string; answerOption: string };
    let b = 0.0;
    if (p.answerOption === "C") b += 0.2;
    if (p.answerOption === "E") b += 0.4;
    if (p.dsType === "ratio" || p.dsType === "percentage") b += 0.2;
    return Math.max(-0.5, Math.min(1.5, b));
  },

  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { dsType: string; answerOption: string };
      return `ds:two_stmt:type=${p.dsType}:answer=${p.answerOption}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(dsTwoStmtGenerator);
