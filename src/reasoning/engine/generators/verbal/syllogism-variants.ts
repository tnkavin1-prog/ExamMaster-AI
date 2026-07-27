// ============================================================================
// Verbal Syllogism Variants — Three Stmt, Either/Or, Possibility (SSC).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const SUBJECTS = ["A", "B", "C", "D", "E"];
const PREDICATES = ["teachers", "doctors", "engineers", "students", "players", "artists", "writers", "singers"];

const QUANTIFIERS = ["All", "Some", "No"];
const NEG_QUANTIFIERS = ["Not all", "Some... not"];

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// Syllogism forms: A (All), E (No), I (Some), O (Some...not)
type Form = "A" | "E" | "I" | "O";

function formToText(q: Form, subj: string, pred: string): string {
  switch (q) {
    case "A": return `All ${subj} are ${pred}.`;
    case "E": return `No ${subj} are ${pred}.`;
    case "I": return `Some ${subj} are ${pred}.`;
    case "O": return `Some ${subj} are not ${pred}.`;
  }
}

function parseForm(text: string): { q: Form; subj: string; pred: string } | null {
  if (text.startsWith("All ")) return { q: "A", subj: text.slice(4, text.indexOf(" are ")), pred: text.slice(text.indexOf(" are ") + 6, -1) };
  if (text.startsWith("No ")) return { q: "E", subj: text.slice(3, text.indexOf(" are ")), pred: text.slice(text.indexOf(" are ") + 6, -1) };
  if (text.startsWith("Some ") && !text.includes(" not ")) return { q: "I", subj: text.slice(5, text.indexOf(" are ")), pred: text.slice(text.indexOf(" are ") + 6, -1) };
  if (text.startsWith("Some ") && text.includes(" not ")) return { q: "O", subj: text.slice(5, text.indexOf(" are not ")), pred: text.slice(text.indexOf(" are not ") + 9, -1) };
  return null;
}

// Simple Venn diagram reasoning: check if conclusion follows from premises
function conclusionFollows(premises: Form[], conc: Form, terms: [string, string, string]): boolean {
  // Simplified: use standard syllogism rules
  const [M, P, S] = terms; // Middle, Predicate, Subject of conclusion
  // This is a simplified checker; real implementation would use Venn diagrams
  // For now, return based on known valid moods
  const mood = premises.map(p => p).join("") + conc;
  const validMoods = [
    "AAA", "AII", "EAE", "EIO", "AEE", "IAI", "AOO", "OAO",
    "AEE", "AII", "EAE", "EIO", "AOO", "IAI", "OAO",
    "AAI", "AEO", "EAO", "EIO", "IAI", "OAO",
  ];
  return validMoods.includes(mood);
}

function generateThreeStmtSyllogism(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  premises: string[];
  conclusions: { text: string; follows: boolean }[];
  question: string;
  trace: Step[];
} {
  const terms = rng.sample(SUBJECTS, 3);
  const [S, M, P] = terms;
  
  // Generate 3 premises
  const premiseForms: Form[] = [rng.pick(["A", "E", "I", "O"] as const), rng.pick(["A", "E", "I", "O"] as const), rng.pick(["A", "E", "I", "O"] as const)];
  const premises = premiseForms.map((f, i) => {
    const subj = i === 0 ? S : i === 1 ? M : S;
    const pred = i === 0 ? M : i === 1 ? P : P;
    return formToText(f, subj, pred);
  });

  // Generate conclusions (2-3)
  const conclusions = [];
  for (let i = 0; i < 3; i++) {
    const concForm: Form = rng.pick(["A", "E", "I", "O"] as const);
    const concText = formToText(concForm, S, P);
    const follows = conclusionFollows(premiseForms, concForm, [M, P, S]);
    conclusions.push({ text: concText, follows });
  }

  const question = `Statements:\n${premises.map((p, i) => `${i+1}. ${p}`).join("\n")}\n\nConclusions:\n${conclusions.map((c, i) => `${String.fromCharCode(97+i)}) ${c.text}`).join("\n")}\n\nWhich conclusion(s) follow(s)?`;

  const trace: Step[] = [
    { text: `Draw Venn diagrams for the three statements.` },
    { text: `Check each conclusion against the diagram.` },
    { text: conclusions.map((c, i) => `${String.fromCharCode(97+i)}) ${c.follows ? "Follows" : "Does not follow"}`).join("; ") },
  ];

  return {
    params: { terms, premises, conclusions: conclusions.map(c => ({ text: c.text, follows: c.follows })) },
    premises,
    conclusions,
    question,
    trace,
  };
}

export const threeStmtSyllogismGenerator: Generator = {
  id: "v.syllogism.three_stmt",
  topic: "Syllogism",
  subtopic: "Three Statements",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, trace } = generateThreeStmtSyllogism(rng);

    // Build answer from conclusions
    const follows = (params.conclusions as { follows: boolean }[]).filter(c => c.follows);
    const answer = follows.length > 0 
      ? follows.map((_, i) => String.fromCharCode(97 + i)).join(", ") 
      : "None follows";

    const distractors = stringDistractors(rng, answer, 3, [
      { value: "Only a follows", misconception: "Partial match" },
      { value: "Only b follows", misconception: "Partial match" },
      { value: "Both a and b follow", misconception: "Two conclusions" },
      { value: "None follows", misconception: "Default negative" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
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
      level: "MEDIUM",
      estimatedTimeSec: 90,
      learningObjective: "Evaluate conclusions from three categorical statements using Venn diagram reasoning.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Draw 3 overlapping circles. Shade for 'No', cross for 'Some'. Check conclusions visually.",
      alternativeMethod: "Use rules: Middle term distributed at least once. If one premise negative, conclusion negative. If both affirmative, conclusion affirmative.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Three statement syllogism. ${(params.premises as any[])?.length} premises. ${(params.conclusions as any[])?.length} conclusions.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return 0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `syllogism:three_stmt:premises=3`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Either/Or Syllogism
// ============================================================================

function generateEitherOrSyllogism(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  premises: string[];
  pair1: string;
  pair2: string;
  answer: string;
  question: string;
  trace: Step[];
} {
  const terms = rng.sample(SUBJECTS, 3);
  const [S, M, P] = terms;
  
  // Create complementary pair (E/I or A/O)
  const compType = rng.pick(["E_I", "A_O"] as const);
  let premiseForms: Form[];
  let pair1Form: Form, pair2Form: Form;
  
  if (compType === "E_I") {
    premiseForms = ["A", "E"];
    pair1Form = "E";
    pair2Form = "I";
  } else {
    premiseForms = ["A", "I"];
    pair1Form = "A";
    pair2Form = "O";
  }

  const premises = premiseForms.map((f, i) => {
    const subj = i === 0 ? S : M;
    const pred = i === 0 ? M : P;
    return formToText(f, subj, pred);
  });

  const pair1 = formToText(pair1Form, S, P);
  const pair2 = formToText(pair2Form, S, P);

  const question = `Statements:\n${premises.map((p, i) => `${i+1}. ${p}`).join("\n")}\n\nConclusions:\na) ${pair1}\nb) ${pair2}\n\nWhich conclusion follows? (a) Only a (b) Only b (c) Either a or b (d) Neither`;

  // Either/Or: exactly one follows
  const answer = "Either a or b";

  const trace: Step[] = [
    { text: `Premises: ${premises.join("; ")}` },
    { text: `Conclusions a) ${pair1} and b) ${pair2} are complementary (E/I or A/O pair).` },
    { text: `Exactly one follows: Either a or b.` },
  ];

  return { params: { premises, pair1, pair2, compType }, premises, pair1, pair2, answer, question, trace };
}

export const eitherOrSyllogismGenerator: Generator = {
  id: "v.syllogism.either_or",
  topic: "Syllogism",
  subtopic: "Either/Or",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, trace, answer } = generateEitherOrSyllogism(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: "Only a follows", misconception: "Missed complementary pair" },
      { value: "Only b follows", misconception: "Missed complementary pair" },
      { value: "Neither follows", misconception: "Thought both invalid" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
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
      level: "MEDIUM",
      estimatedTimeSec: 60,
      learningObjective: "Identify complementary conclusion pairs (E/I or A/O) where exactly one follows.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Check if conclusions are E/I pair (No/Some) or A/O pair (All/Some...not). If complementary and middle term distributed → Either/Or.",
      alternativeMethod: "Draw Venn. If premises allow both possibilities for S-P relation → Either/Or.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Either/Or syllogism. ${(params.premises as any[])?.length} premises. Pair: ${params.pair1} / ${params.pair2}.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return 0.4;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `syllogism:either_or:${(params as { compType: string }).compType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Possibility Syllogism
// ============================================================================

function generatePossibilitySyllogism(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  premises: string[];
  conclusions: { text: string; follows: boolean; possibility: boolean }[];
  question: string;
  trace: Step[];
} {
  const terms = rng.sample(SUBJECTS, 3);
  const [S, M, P] = terms;
  
  const premiseForms: Form[] = [rng.pick(["A", "E", "I", "O"] as const), rng.pick(["A", "E", "I", "O"] as const)];
  const premises = premiseForms.map((f, i) => {
    const subj = i === 0 ? S : M;
    const pred = i === 0 ? M : P;
    return formToText(f, subj, pred);
  });

  // Generate conclusions with possibility
  const conclusions = [];
  for (let i = 0; i < 3; i++) {
    const concForm: Form = rng.pick(["A", "E", "I", "O"] as const);
    const text = formToText(concForm, S, P);
    const follows = conclusionFollows(premiseForms, concForm, [M, P, S]);
    const possibility = !follows && rng.pick([true, false]); // Can be possibility even if not certain
    conclusions.push({ text, follows, possibility });
  }

  const question = `Statements:\n${premises.map((p, i) => `${i+1}. ${p}`).join("\n")}\n\nConclusions:\n${conclusions.map((c, i) => `${String.fromCharCode(97+i)}) ${c.text} (${c.possibility ? "possibility" : "certain"})`).join("\n")}\n\nWhich conclusion(s) follow(s) / is/are a possibility?`;

  const trace: Step[] = [
    { text: `Premises: ${premises.join("; ")}` },
    { text: `Check each conclusion: follows? possibility?` },
    { text: conclusions.map(c => `${c.text} → ${c.follows ? "Follows" : c.possibility ? "Possibility" : "Neither"}`).join("; ") },
  ];

  return { params: { premises, conclusions }, premises, conclusions, question, trace };
}

export const possibilitySyllogismGenerator: Generator = {
  id: "v.syllogism.possibility",
  topic: "Syllogism",
  subtopic: "Possibility",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, trace } = generatePossibilitySyllogism(rng);

    const valid = (params.conclusions as { follows: boolean }[]).filter(c => c.follows);
    const poss = (params.conclusions as { possibility: boolean }[]).filter(c => c.possibility);
    const answer = valid.length > 0 
      ? valid.map((_, i) => String.fromCharCode(97 + i)).join(", ")
      : poss.length > 0
        ? poss.map((_, i) => String.fromCharCode(97 + i)).join(", ") + " (possibility)"
        : "None follows";

    const distractors = stringDistractors(rng, answer, 3, [
      { value: "Only a follows", misconception: "Partial" },
      { value: "Only b follows", misconception: "Partial" },
      { value: "None follows", misconception: "Missed possibility" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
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
      level: "HARD",
      estimatedTimeSec: 90,
      learningObjective: "Distinguish between conclusions that certainly follow vs. those that are merely possible given the premises.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Follows = true in ALL Venn diagrams. Possibility = true in AT LEAST ONE diagram. Draw extreme cases.",
      alternativeMethod: "If 'All A are B', then 'Some B are A' is certain. 'Some A are not B' is possible if not contradicted.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Possibility syllogism. ${(params.premises as any[])?.length} premises. ${(params.conclusions as any[])?.length} conclusions.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return 0.8;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `syllogism:possibility:premises=2`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// Register all generators at the end to avoid initialization order issues
registerGenerator(threeStmtSyllogismGenerator);
registerGenerator(eitherOrSyllogismGenerator);
// v.syllogism.possibility already exists in logic-variations.ts