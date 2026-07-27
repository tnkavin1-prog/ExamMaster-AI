// ============================================================================
// v.decision.eligibility — Decision Making: Eligibility Criteria.
// v.decision.course_action — Decision Making: Course of Action.
// ----------------------------------------------------------------------------
// SSC pattern: Given eligibility criteria and a candidate's profile, decide
// if they are eligible/referred/rejected. For course of action: given a
// problem statement, determine which actions logically follow.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, type AnswerSpec } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"];

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// ============================================================================
// 1. v.decision.eligibility
// ============================================================================

type Decision = "eligible" | "not_eligible" | "refer_to_committee" | "data_inadequate";
type Category = "GEN" | "OBC" | "SC" | "ST";

interface Criteria {
  minAge: number; maxAge: number;
  minQualification: string;
  minMarks: number;
  category: Category;
  ageRelaxation: Record<string, number>;
  marksRelaxation: Record<string, number>;
}

interface Candidate {
  age: number; qualification: string; marks: number; category: Category; experience: number;
}

const QUAL_ORDER = ["10th", "12th", "Graduate", "PG", "PhD"];
const NAMES = ["Rahul", "Priya", "Amit", "Sneha", "Vikram", "Anita", "Ravi", "Kavya"];

function buildEligibilityProblem(rng: GenContext["rng"]): {
  params: Record<string, unknown>; prompt: string; answer: string;
  distractors: AnswerSpec[]; trace: Step[]; explanation: string; a11y: string;
} {
  const name = rng.pick(NAMES);
  const category = rng.pick<Category>(["GEN", "OBC", "SC", "ST"]);
  const criteria: Criteria = {
    minAge: 21, maxAge: 30,
    minQualification: "Graduate",
    minMarks: 60,
    category: "GEN",
    ageRelaxation: { OBC: 3, SC: 5, ST: 5 },
    marksRelaxation: { OBC: 5, SC: 10, ST: 10 },
  };

  const decisionMode = rng.int(0, 3);
  let candidate: Candidate;
  let decision: Decision;
  let reason: string;

  if (decisionMode === 0) {
    candidate = { age: rng.int(criteria.minAge, criteria.maxAge), qualification: "Graduate", marks: rng.int(criteria.minMarks + 5, 85), category: "GEN", experience: rng.int(0, 5) };
    decision = "eligible";
    reason = `${name} meets all criteria: age ${candidate.age} (within ${criteria.minAge}-${criteria.maxAge}), qualification ${candidate.qualification} (≥ ${criteria.minQualification}), marks ${candidate.marks}% (≥ ${criteria.minMarks}%), category ${candidate.category}.`;
  } else if (decisionMode === 1) {
    const relaxAge = criteria.ageRelaxation[category] ?? 0;
    const relaxMarks = criteria.marksRelaxation[category] ?? 0;
    const meetsAge = category === "GEN" ? rng.int(criteria.minAge, criteria.maxAge) : rng.int(criteria.minAge, criteria.maxAge + relaxAge);
    candidate = { age: meetsAge, qualification: "Graduate", marks: rng.int(criteria.minMarks - 15, criteria.minMarks + relaxMarks - 1), category, experience: rng.int(0, 3) };
    const ageOk = category === "GEN" ? (candidate.age >= criteria.minAge && candidate.age <= criteria.maxAge) : (candidate.age >= criteria.minAge && candidate.age <= criteria.maxAge + relaxAge);
    const marksOk = category === "GEN" ? candidate.marks >= criteria.minMarks : candidate.marks >= criteria.minMarks - (relaxMarks > 0 ? relaxMarks / 2 : 0);
    if (ageOk && !marksOk) { decision = "refer_to_committee"; reason = `${name} meets age and qualification criteria but marks (${candidate.marks}%) are slightly below the relaxed threshold for ${candidate.category} category. Refer to committee.`; }
    else if (!ageOk && marksOk) { decision = "not_eligible"; reason = `${name} is ${candidate.age} years old, exceeding the maximum age of ${criteria.maxAge + relaxAge} (with relaxation) for ${candidate.category} category.`; }
    else if (!ageOk && !marksOk) { decision = "not_eligible"; reason = `${name} fails multiple criteria: age ${candidate.age} (outside limits) and marks ${candidate.marks}% (below threshold).`; }
    else { decision = "eligible"; reason = `${name} meets all criteria with applicable relaxations.`; }
  } else if (decisionMode === 2) {
    candidate = { age: 19, qualification: "12th", marks: rng.int(50, 75), category: rng.pick(["GEN", "OBC"]), experience: 0 };
    decision = "not_eligible";
    reason = `${name} does not meet the minimum age (${candidate.age} < ${criteria.minAge}) and qualification (${candidate.qualification} < ${criteria.minQualification}).`;
  } else {
    candidate = { age: rng.int(22, 28), qualification: "Graduate", marks: rng.int(55, 70), category, experience: rng.int(1, 4) };
    decision = "refer_to_committee";
    reason = `${name} nearly meets all criteria but marks (${candidate.marks}%) are close to the threshold (${criteria.minMarks}%). Decision referred to committee.`;
  }

  const decisionLabels: Record<Decision, string> = {
    eligible: "The candidate is eligible",
    not_eligible: "The candidate is not eligible",
    refer_to_committee: "The case should be referred to the committee",
    data_inadequate: "Data inadequate to take a decision",
  };

  const wrongDecisions = (Object.keys(decisionLabels) as Decision[]).filter(d => d !== decision && d !== "data_inadequate");
  const shuffled = rng.shuffle(wrongDecisions);
  const distractorTexts: AnswerSpec[] = shuffled.slice(0, 3).map(d => ({
    text: decisionLabels[d],
    misconception: `Confused the eligibility decision — ${d.replace(/_/g, " ")}`,
  }));
  while (distractorTexts.length < 3) {
    distractorTexts.push({
      text: decisionLabels.data_inadequate,
      misconception: "Data was actually adequate to make a decision",
    });
  }
  const distractors = distractorTexts.slice(0, 3);

  const trace: Step[] = [
    { text: `Candidate: ${name}, Age ${candidate.age}, Qualification ${candidate.qualification}, Marks ${candidate.marks}%, Category ${candidate.category}` },
    { text: `Check age: ${candidate.age} in [${criteria.minAge}, ${criteria.maxAge + (criteria.ageRelaxation[candidate.category] ?? 0)}] → ${candidate.age >= criteria.minAge && candidate.age <= criteria.maxAge + (criteria.ageRelaxation[candidate.category] ?? 0) ? "OK" : "FAIL"}` },
    { text: `Check qualification: ${candidate.qualification} ≥ ${criteria.minQualification} → ${QUAL_ORDER.indexOf(candidate.qualification) >= QUAL_ORDER.indexOf(criteria.minQualification) ? "OK" : "FAIL"}` },
    { text: `Check marks: ${candidate.marks}% ≥ ${criteria.minMarks - (criteria.marksRelaxation[candidate.category] ?? 0) / 2}% → ${candidate.marks >= criteria.minMarks - (criteria.marksRelaxation[candidate.category] ?? 0) / 2 ? "OK" : "FAIL"}` },
    { text: `Decision: ${decisionLabels[decision]}.` },
  ];

  return {
    params: { candidate, criteria, decision },
    prompt: `Eligibility Criteria:\n- Age: ${criteria.minAge}-${criteria.maxAge} years\n- Qualification: ${criteria.minQualification} minimum\n- Marks: ${criteria.minMarks}% minimum\n- Age relaxation: ${Object.entries(criteria.ageRelaxation).map(([k, v]) => `${k}: ${v} years`).join(", ")}\n- Marks relaxation: ${Object.entries(criteria.marksRelaxation).map(([k, v]) => `${k}: ${v}%`).join(", ")}\n\nCandidate Profile:\nName: ${name}\nAge: ${candidate.age}\nQualification: ${candidate.qualification}\nMarks: ${candidate.marks}%\nCategory: ${candidate.category}\nExperience: ${candidate.experience} years\n\nWhich conclusion is correct?`,
    answer: decisionLabels[decision],
    distractors,
    trace,
    explanation: reason,
    a11y: `Eligibility decision for ${name}. Age ${candidate.age}, qualification ${candidate.qualification}, marks ${candidate.marks}%, category ${candidate.category}. Decision: ${decisionLabels[decision]}.`,
  };
}

export const decisionEligibilityGenerator: Generator = {
  id: "v.decision.eligibility",
  topic: "Decision Making",
  subtopic: "Eligibility Criteria",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildEligibilityProblem(rng);
    const { options, correctOptionId } = assembleOptions(rng, { text: problem.answer }, problem.distractors);

    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: "MEDIUM",
      estimatedTimeSec: 90,
      learningObjective: "Apply given eligibility criteria to a candidate profile and determine the correct decision.",
      prompt: problem.prompt, options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation,
      shortcut: "Check each criterion independently in order: age, qualification, marks, category relaxation — if any fails, reject.",
      alternativeMethod: "Create a checklist from the criteria and mark pass/fail for each; the decision follows from how many pass.",
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "",
      diversityAttempt: 0,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { decision: Decision };
    if (p.decision === "refer_to_committee") return 0.4;
    if (p.decision === "not_eligible") return 0.1;
    return -0.2;
  },

  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { candidate: Candidate; decision: Decision };
      return `decision:eligibility:cat=${p.candidate.category}:dec=${p.decision}`;
    },
    historySize: 200, maxRetries: 10, similarityThreshold: 1.0,
  },
};

registerGenerator(decisionEligibilityGenerator);

// ============================================================================
// 2. v.decision.course_action
// ============================================================================

interface CourseAction {
  text: string; follows: boolean; reason: string;
}

const PROBLEMS = [
  { stmt: "Instances of road rage and reckless driving have increased in the city, causing accidents and fatalities.", actions: [
    { text: "The traffic police should conduct surprise checks and impose heavy fines on violators.", follows: true, reason: "Immediate enforcement action is practical." },
    { text: "The government should ban all private vehicles in the city.", follows: false, reason: "Extreme measure not proportionate to the problem." },
    { text: "A public awareness campaign on road safety should be launched.", follows: true, reason: "Addresses root cause through education." },
  ]},
  { stmt: "The water level in the city's main reservoir has dropped to a critical low due to poor rainfall.", actions: [
    { text: "The government should impose restrictions on non-essential water usage.", follows: true, reason: "Practical immediate conservation measure." },
    { text: "All residents should be asked to relocate to nearby cities.", follows: false, reason: "Extreme and impractical." },
    { text: "An alternative water supply plan, including tanker supply, should be arranged.", follows: true, reason: "Alternative arrangement addresses the shortage." },
  ]},
  { stmt: "Many students in rural areas lack access to quality education due to shortage of teachers and schools.", actions: [
    { text: "The government should recruit more teachers for rural schools.", follows: true, reason: "Directly addresses the teacher shortage." },
    { text: "All rural students should be transferred to urban schools.", follows: false, reason: "Impractical and disruptive." },
    { text: "Online education platforms should be promoted in rural areas with infrastructure support.", follows: true, reason: "Leverages technology to bridge the gap." },
  ]},
  { stmt: "The number of cyber fraud cases in the country has risen sharply in the last year.", actions: [
    { text: "Banks should educate customers about safe online banking practices.", follows: true, reason: "Customer awareness reduces fraud risk." },
    { text: "The government should ban all online transactions permanently.", follows: false, reason: "Extreme measure that harms legitimate users." },
    { text: "Cyber crime cells should be strengthened and given more resources.", follows: true, reason: "Enforcement and investigation capacity building." },
  ]},
  { stmt: "Air pollution levels in the city have reached hazardous levels during winter months.", actions: [
    { text: "The government should impose temporary restrictions on construction activities and vehicle use.", follows: true, reason: "Targeted restriction during high-pollution period." },
    { text: "All factories in the city should be permanently shut down.", follows: false, reason: "Extreme economic impact without proportional benefit." },
    { text: "A long-term plan for expanding green cover and public transport should be implemented.", follows: true, reason: "Addresses root causes of pollution." },
  ]},
  { stmt: "The pass percentage of students in government schools has been declining for three consecutive years.", actions: [
    { text: "The education department should review the curriculum and teaching methods.", follows: true, reason: "Root-cause analysis leading to improvement." },
    { text: "All students who failed should be promoted anyway to avoid discouragement.", follows: false, reason: "Does not address the problem; lowers standards." },
    { text: "Extra coaching classes and remedial programs should be introduced for weak students.", follows: true, reason: "Targeted intervention for improvement." },
  ]},
];

function buildCourseActionProblem(rng: GenContext["rng"]): {
  params: Record<string, unknown>; prompt: string; answer: string;
  distractors: AnswerSpec[]; trace: Step[]; explanation: string; a11y: string;
} {
  const problem = rng.pick(PROBLEMS);
  const chosenActions = rng.sample(problem.actions, 3);
  const followList = chosenActions.filter(a => a.follows).map(a => a.text.substring(0, 40) + "...");
  const notFollowList = chosenActions.filter(a => !a.follows).map(a => a.text.substring(0, 40) + "...");

  const allFollow = followList.length === 3;
  const noneFollow = followList.length === 0;

  let answer: string;
  if (allFollow) answer = "All actions follow";
  else if (noneFollow) answer = "None follows";
  else answer = followList.join(", ") + " follow";

  const wrongOptions: string[] = [];
  if (!allFollow) wrongOptions.push("All actions follow");
  if (!noneFollow) wrongOptions.push("None follows");
  if (followList.length > 0 && notFollowList.length > 0) {
    wrongOptions.push(...notFollowList.map(t => `${t} follows`));
    wrongOptions.push(...followList.map(t => `${t} does not follow`));
  }
  const unique = [...new Set(wrongOptions)].filter(o => o !== answer);
  rng.shuffle(unique);
  const distractors = unique.slice(0, 3).map(text => ({ text, misconception: "Misjudged which actions are practical and appropriate" } as AnswerSpec));

  const trace: Step[] = [
    { text: `Problem: ${problem.stmt}` },
    ...chosenActions.map(a => ({ text: `${a.follows ? "✓" : "✗"} ${a.text} — ${a.reason}` })),
    { text: `Thus: ${answer}` },
  ];

  return {
    params: { problemIndex: PROBLEMS.indexOf(problem), actions: chosenActions.map(a => ({ text: a.text, follows: a.follows })) },
    prompt: `Statement: ${problem.stmt}\n\nWhich of the following courses of action logically follow(s)?\n` + chosenActions.map((a, i) => `(${i + 1}) ${a.text}`).join("\n"),
    answer, distractors, trace,
    explanation: trace.map(t => t.text).join(". "),
    a11y: `Course of action. Problem: ${problem.stmt.substring(0, 80)}... Choose which actions follow.`,
  };
}

export const decisionCourseActionGenerator: Generator = {
  id: "v.decision.course_action",
  topic: "Decision Making",
  subtopic: "Course of Action",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildCourseActionProblem(rng);
    const { options, correctOptionId } = assembleOptions(rng, { text: problem.answer }, problem.distractors);

    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: "MEDIUM",
      estimatedTimeSec: 90,
      learningObjective: "Evaluate whether proposed courses of action logically follow from a given problem statement.",
      prompt: problem.prompt, options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation,
      shortcut: "An action follows if it is practical, addresses the problem, and is proportionate. Reject extreme, irrelevant, or vague actions.",
      alternativeMethod: "For each action, ask: (1) does it address the problem? (2) is it practical? (3) is it proportionate? If yes to all, it follows.",
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "",
      diversityAttempt: 0,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { actions: Array<{ follows: boolean }> };
    const follows = p.actions.filter(a => a.follows).length;
    if (follows === 1 || follows === 2) return 0.3;
    return -0.1;
  },

  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { problemIndex: number; actions: Array<{ follows: boolean }> };
      return `decision:course:prob=${p.problemIndex}:follows=${p.actions.filter(a => a.follows).length}`;
    },
    historySize: 200, maxRetries: 10, similarityThreshold: 1.0,
  },
};

registerGenerator(decisionCourseActionGenerator);
