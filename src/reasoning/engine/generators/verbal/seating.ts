// ============================================================================
// Verbal Seating Arrangements — Linear & Circular puzzles (SSC pattern).
// ----------------------------------------------------------------------------
// All generators produce deterministic questions from seed via constraint solving.
// Algorithm: Generate all permutations → Filter by constraints → Pick one valid
// arrangement as ground truth → Formulate question → Generate distractors.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

// Helper to compute structural hash for QuestionInstance
function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({
    g: generatorId,
    p: params,
    t: topic,
    s: subtopic,
    d: difficulty.toFixed(2),
  });
}

const PERSONS = ["A", "B", "C", "D", "E", "F", "G", "H", "P", "Q", "R", "S", "T", "U", "V", "W"];

// ============================================================================
// Constraint Types & Solver
// ============================================================================

type Direction = "left" | "right" | "cw" | "ccw";

interface LinearConstraint {
  type: "relative" | "absolute" | "extreme" | "between" | "adjacent" | "not_adjacent";
  anchor?: string;
  target?: string;
  offset?: number;
  direction?: Direction;
  person?: string;
  position?: number;
  side?: "left" | "right";
  middle?: string;
  left?: string;
  right?: string;
  a?: string;
  b?: string;
}

interface CircularConstraint {
  type: "relative_cw" | "relative_ccw" | "opposite" | "adjacent" | "between_cw";
  anchor?: string;
  target?: string;
  offset?: number;
  a?: string;
  b?: string;
  middle?: string;
  left?: string;
  right?: string;
}

interface DoubleRowConstraint {
  type: "facing" | "same_side_relative" | "diagonal";
  top?: string;
  bottom?: string;
  row?: "top" | "bottom";
  anchor?: string;
  target?: string;
  offset?: number;
  direction?: Direction;
}

interface PersonFacing {
  name: string;
  facing: "N" | "S"; // North or South
}

type FacingDir = "in" | "out";

// Convert constraint objects to plain objects for params storage
function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

// Check if a linear arrangement satisfies all constraints
function checkLinearConstraints(arr: string[], constraints: LinearConstraint[]): boolean {
  const pos = new Map<string, number>();
  arr.forEach((p, i) => pos.set(p, i));
  const n = arr.length;

  for (const c of constraints) {
    switch (c.type) {
      case "relative": {
        if (!c.anchor || !c.target || c.offset === undefined || !c.direction) return false;
        const aPos = pos.get(c.anchor);
        const tPos = pos.get(c.target);
        if (aPos === undefined || tPos === undefined) return false;
        const expected = c.direction === "left" ? aPos - c.offset : aPos + c.offset;
        if (tPos !== expected) return false;
        break;
      }
      case "absolute": {
        if (!c.person || c.position === undefined) return false;
        if (pos.get(c.person) !== c.position) return false;
        break;
      }
      case "extreme": {
        if (!c.person || !c.side) return false;
        const p = pos.get(c.person);
        if (p === undefined) return false;
        if (c.side === "left" && p !== 0) return false;
        if (c.side === "right" && p !== n - 1) return false;
        break;
      }
      case "between": {
        if (!c.middle || !c.left || !c.right) return false;
        const m = pos.get(c.middle);
        const l = pos.get(c.left);
        const r = pos.get(c.right);
        if (m === undefined || l === undefined || r === undefined) return false;
        if (!((l < m && m < r) || (r < m && m < l))) return false;
        break;
      }
      case "adjacent": {
        if (!c.a || !c.b) return false;
        if (Math.abs(pos.get(c.a)! - pos.get(c.b)!) !== 1) return false;
        break;
      }
      case "not_adjacent": {
        if (!c.a || !c.b) return false;
        if (Math.abs(pos.get(c.a)! - pos.get(c.b)!) === 1) return false;
        break;
      }
    }
  }
  return true;
}

// Check circular constraints
function checkCircularConstraints(arr: string[], constraints: CircularConstraint[]): boolean {
  const pos = new Map<string, number>();
  arr.forEach((p, i) => pos.set(p, i));
  const n = arr.length;

  for (const c of constraints) {
    switch (c.type) {
      case "relative_cw": {
        if (!c.anchor || !c.target || c.offset === undefined) return false;
        const a = pos.get(c.anchor);
        const t = pos.get(c.target);
        if (a === undefined || t === undefined) return false;
        if ((a + c.offset) % n !== t) return false;
        break;
      }
      case "relative_ccw": {
        if (!c.anchor || !c.target || c.offset === undefined) return false;
        const a = pos.get(c.anchor);
        const t = pos.get(c.target);
        if (a === undefined || t === undefined) return false;
        if ((a - c.offset + n) % n !== t) return false;
        break;
      }
      case "opposite": {
        if (!c.a || !c.b) return false;
        const a = pos.get(c.a);
        const b = pos.get(c.b);
        if (a === undefined || b === undefined) return false;
        if ((a + n / 2) % n !== b) return false;
        break;
      }
      case "adjacent": {
        if (!c.a || !c.b) return false;
        const a = pos.get(c.a);
        const b = pos.get(c.b);
        if (a === undefined || b === undefined) return false;
        const diff = Math.abs(a - b);
        if (diff !== 1 && diff !== n - 1) return false;
        break;
      }
      case "between_cw": {
        if (!c.middle || !c.left || !c.right) return false;
        const m = pos.get(c.middle);
        const l = pos.get(c.left);
        const r = pos.get(c.right);
        if (m === undefined || l === undefined || r === undefined) return false;
        if (!((l + 1) % n === m && (m + 1) % n === r)) return false;
        break;
      }
    }
  }
  return true;
}

// Check double row constraints
function checkDoubleRowConstraints(
  top: string[],
  bottom: string[],
  constraints: DoubleRowConstraint[]
): boolean {
  const topPos = new Map<string, number>();
  const bottomPos = new Map<string, number>();
  top.forEach((p, i) => topPos.set(p, i));
  bottom.forEach((p, i) => bottomPos.set(p, i));

  for (const c of constraints) {
    switch (c.type) {
      case "facing": {
        if (!c.top || !c.bottom) return false;
        if (topPos.get(c.top) !== bottomPos.get(c.bottom)) return false;
        break;
      }
      case "same_side_relative": {
        if (!c.row || !c.anchor || !c.target || c.offset === undefined || !c.direction) return false;
        const pos = c.row === "top" ? topPos : bottomPos;
        const a = pos.get(c.anchor);
        const t = pos.get(c.target);
        if (a === undefined || t === undefined) return false;
        const expected = c.direction === "left" ? a - c.offset : a + c.offset;
        if (t !== expected) return false;
        break;
      }
      case "diagonal": {
        if (!c.top || !c.bottom) return false;
        const tp = topPos.get(c.top);
        const bp = bottomPos.get(c.bottom);
        if (tp === undefined || bp === undefined) return false;
        if (Math.abs(tp - bp) !== 1) return false;
        break;
      }
    }
  }
  return true;
}

// Find all valid arrangements via backtracking with constraint propagation
function solveLinear(
  persons: string[],
  constraints: LinearConstraint[],
  rng: GenContext["rng"]
): string[] {
  const n = persons.length;
  const result: string[] = [];

  if (n > 8) {
    for (let attempt = 0; attempt < 10000; attempt++) {
      const shuffled = rng.shuffle([...persons]);
      if (checkLinearConstraints(shuffled, constraints)) {
        return shuffled;
      }
    }
    return [];
  }

  const used = new Set<string>();
  const current: string[] = [];

  function backtrack(): boolean {
    if (current.length === n) {
      if (checkLinearConstraints(current, constraints)) {
        result.push(...current);
        return true;
      }
      return false;
    }

    for (const p of rng.shuffle([...persons])) {
      if (used.has(p)) continue;
      
      current.push(p);
      used.add(p);
      
      let ok = true;
      for (const c of constraints) {
        if (c.type === "absolute" && c.person === p && c.position !== current.length - 1) {
          ok = false; break;
        }
        if (c.type === "extreme" && c.person === p) {
          if (c.side === "left" && current.length - 1 !== 0) { ok = false; break; }
          if (c.side === "right" && current.length !== n) { /* can't verify yet */ }
        }
      }
      
      if (ok && backtrack()) return true;
      
      current.pop();
      used.delete(p);
    }
    return false;
  }

  backtrack();
  return result;
}

// Solve circular
function solveCircular(
  persons: string[],
  constraints: CircularConstraint[],
  rng: GenContext["rng"]
): string[] {
  const n = persons.length;
  const result: string[] = [];

  const fixed = persons[0];
  const remaining = persons.slice(1);

  if (n > 8) {
    for (let attempt = 0; attempt < 10000; attempt++) {
      const shuffled = [fixed, ...rng.shuffle([...remaining])];
      if (checkCircularConstraints(shuffled, constraints)) {
        return shuffled;
      }
    }
    return [];
  }

  const used = new Set<string>([fixed]);
  const current = [fixed];

  function backtrack(): boolean {
    if (current.length === n) {
      if (checkCircularConstraints(current, constraints)) {
        result.push(...current);
        return true;
      }
      return false;
    }

    for (const p of rng.shuffle([...remaining])) {
      if (used.has(p)) continue;
      current.push(p);
      used.add(p);
      if (backtrack()) return true;
      current.pop();
      used.delete(p);
    }
    return false;
  }

  backtrack();
  return result;
}

// Solve double row
function solveDoubleRow(
  top: string[],
  bottom: string[],
  constraints: DoubleRowConstraint[],
  rng: GenContext["rng"]
): { top: string[]; bottom: string[] } | null {
  const n = top.length;
  
  if (n > 5) {
    for (let attempt = 0; attempt < 50000; attempt++) {
      const t = rng.shuffle([...top]);
      const b = rng.shuffle([...bottom]);
      if (checkDoubleRowConstraints(t, b, constraints)) return { top: t, bottom: b };
    }
    return null;
  }

  const usedTop = new Set<string>();
  const usedBottom = new Set<string>();
  const currentTop: string[] = [];
  const currentBottom: string[] = [];

  function backtrack(row: "top" | "bottom"): boolean {
    if (row === "top") {
      if (currentTop.length === n) return backtrack("bottom");
      for (const p of rng.shuffle([...top])) {
        if (usedTop.has(p)) continue;
        currentTop.push(p);
        usedTop.add(p);
        if (backtrack("top")) return true;
        currentTop.pop();
        usedTop.delete(p);
      }
      return false;
    } else {
      if (currentBottom.length === n) {
        if (checkDoubleRowConstraints(currentTop, currentBottom, constraints)) {
          return true;
        }
        return false;
      }
      for (const p of rng.shuffle([...bottom])) {
        if (usedBottom.has(p)) continue;
        currentBottom.push(p);
        usedBottom.add(p);
        if (backtrack("bottom")) return true;
        currentBottom.pop();
        usedBottom.delete(p);
      }
      return false;
    }
  }

  if (backtrack("top")) {
    return { top: currentTop, bottom: currentBottom };
  }
  return null;
}

// ============================================================================
// Linear — Single Row, All Face North (Same Direction)
// ============================================================================

function generateLinearSame(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  arrangement: string[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(6, 8);
  const selectedPersons = rng.sample(PERSONS, n);
  
  const arrangement = rng.shuffle([...selectedPersons]);
  
  const constraints: LinearConstraint[] = [];
  const numConstraints = rng.int(3, 5);
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["relative", "extreme", "between", "adjacent", "not_adjacent"] as const);
    
    switch (type) {
      case "relative": {
        const anchor = rng.pick(arrangement);
        const direction = rng.pick(["left", "right"]) as Direction;
        const anchorIdx = arrangement.indexOf(anchor);
        const maxOffset = direction === "left" ? anchorIdx : n - 1 - anchorIdx;
        if (maxOffset === 0) { i--; continue; }
        const offset = rng.int(1, maxOffset);
        const target = arrangement[direction === "left" ? anchorIdx - offset : anchorIdx + offset];
        constraints.push({ type: "relative", anchor, target, offset, direction });
        break;
      }
      case "extreme": {
        const person = rng.pick(arrangement);
        const idx = arrangement.indexOf(person);
        const side = idx === 0 ? "left" : idx === n - 1 ? "right" : rng.pick(["left", "right"]) as "left" | "right";
        if ((side === "left" && idx !== 0) || (side === "right" && idx !== n - 1)) { i--; continue; }
        constraints.push({ type: "extreme", person, side });
        break;
      }
      case "between": {
        if (n < 3) { i--; continue; }
        const midIdx = rng.int(1, n - 2);
        constraints.push({ 
          type: "between", 
          middle: arrangement[midIdx], 
          left: arrangement[midIdx - 1], 
          right: arrangement[midIdx + 1] 
        });
        break;
      }
      case "adjacent": {
        const idx = rng.int(0, n - 2);
        constraints.push({ type: "adjacent", a: arrangement[idx], b: arrangement[idx + 1] });
        break;
      }
      case "not_adjacent": {
        const a = rng.pick(arrangement);
        let b = rng.pick(arrangement);
        if (Math.abs(arrangement.indexOf(a) - arrangement.indexOf(b)) === 1) { i--; continue; }
        constraints.push({ type: "not_adjacent", a, b });
        break;
      }
    }
  }

  if (!checkLinearConstraints(arrangement, constraints)) {
    return generateLinearSame(rng);
  }

  const questionType = rng.pick(["position", "neighbour", "between", "extreme"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  switch (questionType) {
    case "position": {
      const target = rng.pick(arrangement);
      const pos = arrangement.indexOf(target) + 1;
      answer = String(pos);
      question = `What is the position of ${target} from the left end?`;
      trace.push({ text: `The arrangement from left to right is: ${arrangement.join(" ")}.` });
      trace.push({ text: `${target} is at position ${pos} from the left.` });
      break;
    }
    case "neighbour": {
      const target = rng.pick(arrangement);
      const pos = arrangement.indexOf(target);
      const neighbours: string[] = [];
      if (pos > 0) neighbours.push(arrangement[pos - 1]);
      if (pos < n - 1) neighbours.push(arrangement[pos + 1]);
      answer = neighbours.join(" and ");
      question = `Who is/are the immediate neighbour(s) of ${target}?`;
      trace.push({ text: `The arrangement from left to right is: ${arrangement.join(" ")}.` });
      trace.push({ text: `${target} is at position ${pos + 1}.` });
      trace.push({ text: `Immediate neighbours are ${answer}.` });
      break;
    }
    case "between": {
      if (n < 3) return generateLinearSame(rng);
      const midIdx = rng.int(1, n - 2);
      const middle = arrangement[midIdx];
      const left = arrangement[midIdx - 1];
      const right = arrangement[midIdx + 1];
      answer = `${left} and ${right}`;
      question = `Who sits between ${left} and ${right}?`;
      trace.push({ text: `The arrangement from left to right is: ${arrangement.join(" ")}.` });
      trace.push({ text: `${middle} sits between ${left} and ${right}.` });
      break;
    }
    case "extreme": {
      const side = rng.pick(["left", "right"]) as "left" | "right";
      const person = side === "left" ? arrangement[0] : arrangement[n - 1];
      answer = person;
      question = `Who sits at the extreme ${side} end?`;
      trace.push({ text: `The arrangement from left to right is: ${arrangement.join(" ")}.` });
      trace.push({ text: `The person at the extreme ${side} end is ${person}.` });
      break;
    }
  }

  return { 
    params: { 
      persons: selectedPersons, 
      constraints: constraints.map(toPlain),
      questionType, 
      target: answer 
    }, 
    arrangement, 
    answer, 
    question, 
    trace 
  };
}

export const linearSameSeatingGenerator: Generator = {
  id: "v.seating.linear_same",
  topic: "Seating Arrangement",
  subtopic: "Linear Single Row (Same Direction)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, arrangement, answer, question, trace } = generateLinearSame(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: String(arrangement.indexOf(params.target as string) + 2), misconception: "Off-by-one error (counted from 0)" },
      { value: String(arrangement.length - arrangement.indexOf(params.target as string)), misconception: "Counted from right instead of left" },
      { value: arrangement[rng.int(0, arrangement.length - 1)], misconception: "Picked a random person" },
      { value: String(rng.int(1, arrangement.length)), misconception: "Random position guess" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";
    
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: (params.persons as string[]).length <= 6 ? "EASY" : (params.persons as string[]).length === 7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 90,
      learningObjective: "Solve linear seating arrangement with all persons facing same direction using relative and absolute constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The final arrangement is ${arrangement.join(" ")}. ${trace[trace.length - 1].text}`,
      shortcut: "Draw a line with numbered positions. Place definite positions first (extremes), then use relative clues.",
      alternativeMethod: "Work backwards from the question: if asked for position of X, trace all clues involving X.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, this.predictDifficulty(params)),
      a11yDescription: `Linear seating arrangement. ${(params.persons as string[]).length} persons in a row all facing North. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { persons: string[]; constraints: unknown[]; questionType: string };
    let b = -0.5;
    if (p.persons.length >= 8) b += 0.8;
    else if (p.persons.length === 7) b += 0.4;
    b += p.constraints.length * 0.1;
    return Math.max(-1.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { persons: string[]; constraints: unknown[]; questionType: string };
      return `seating:linear_same:persons=${p.persons.length}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Linear — Single Row, Mixed Facing Directions
// ============================================================================

function generateLinearMixed(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  arrangement: PersonFacing[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(6, 8);
  const selectedPersons = rng.sample(PERSONS, n);
  
  const arrangement: PersonFacing[] = selectedPersons.map(p => ({
    name: p,
    facing: rng.pick(["N", "S"])
  }));
  
  if (arrangement.every(p => p.facing === "N")) {
    arrangement[rng.int(0, n - 1)].facing = "S";
  }
  if (arrangement.every(p => p.facing === "S")) {
    arrangement[rng.int(0, n - 1)].facing = "N";
  }

  const namesArr = arrangement.map(p => p.name);
  
  const constraints: LinearConstraint[] = [];
  const numConstraints = rng.int(3, 5);
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["relative", "extreme", "between", "adjacent", "not_adjacent"] as const);
    
    switch (type) {
      case "relative": {
        const anchor = rng.pick(namesArr);
        const direction = rng.pick(["left", "right"]) as Direction;
        const anchorIdx = namesArr.indexOf(anchor);
        const maxOffset = direction === "left" ? anchorIdx : n - 1 - anchorIdx;
        if (maxOffset === 0) { i--; continue; }
        const offset = rng.int(1, maxOffset);
        const target = namesArr[direction === "left" ? anchorIdx - offset : anchorIdx + offset];
        constraints.push({ type: "relative", anchor, target, offset, direction });
        break;
      }
      case "extreme": {
        const person = rng.pick(namesArr);
        const idx = namesArr.indexOf(person);
        const side = idx === 0 ? "left" : idx === n - 1 ? "right" : rng.pick(["left", "right"]) as "left" | "right";
        if ((side === "left" && idx !== 0) || (side === "right" && idx !== n - 1)) { i--; continue; }
        constraints.push({ type: "extreme", person, side });
        break;
      }
      case "between": {
        if (n < 3) { i--; continue; }
        const midIdx = rng.int(1, n - 2);
        constraints.push({ 
          type: "between", 
          middle: namesArr[midIdx], 
          left: namesArr[midIdx - 1], 
          right: namesArr[midIdx + 1] 
        });
        break;
      }
      case "adjacent": {
        const idx = rng.int(0, n - 2);
        constraints.push({ type: "adjacent", a: namesArr[idx], b: namesArr[idx + 1] });
        break;
      }
      case "not_adjacent": {
        const a = rng.pick(namesArr);
        let b = rng.pick(namesArr);
        if (Math.abs(namesArr.indexOf(a) - namesArr.indexOf(b)) === 1) { i--; continue; }
        constraints.push({ type: "not_adjacent", a, b });
        break;
      }
    }
  }

  if (!checkLinearConstraints(namesArr, constraints)) {
    return generateLinearMixed(rng);
  }

  const questionType = rng.pick(["position", "neighbour", "facing", "between"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  switch (questionType) {
    case "position": {
      const target = rng.pick(arrangement);
      const pos = namesArr.indexOf(target.name) + 1;
      answer = String(pos);
      question = `What is the position of ${target.name} from the left end?`;
      trace.push({ text: `The arrangement from left to right: ${namesArr.join(" ")}.` });
      trace.push({ text: `${target.name} is at position ${pos}.` });
      break;
    }
    case "neighbour": {
      const target = rng.pick(arrangement);
      const pos = namesArr.indexOf(target.name);
      const neighbours: string[] = [];
      if (pos > 0) neighbours.push(arrangement[pos - 1].name);
      if (pos < n - 1) neighbours.push(arrangement[pos + 1].name);
      answer = neighbours.join(" and ");
      question = `Who is/are the immediate neighbour(s) of ${target.name}?`;
      trace.push({ text: `The arrangement: ${namesArr.join(" ")}.` });
      trace.push({ text: `${target.name} at position ${pos + 1}, neighbours: ${answer}.` });
      break;
    }
    case "facing": {
      const target = rng.pick(arrangement);
      answer = target.facing === "N" ? "North" : "South";
      question = `Which direction does ${target.name} face?`;
      trace.push({ text: `Arrangement: ${namesArr.join(" ")}.` });
      trace.push({ text: `${target.name} faces ${answer}.` });
      break;
    }
    case "between": {
      if (n < 3) return generateLinearMixed(rng);
      const midIdx = rng.int(1, n - 2);
      const middle = arrangement[midIdx].name;
      const left = arrangement[midIdx - 1].name;
      const right = arrangement[midIdx + 1].name;
      answer = `${left} and ${right}`;
      question = `Who sits between ${left} and ${right}?`;
      trace.push({ text: `Arrangement: ${namesArr.join(" ")}.` });
      trace.push({ text: `${middle} sits between ${left} and ${right}.` });
      break;
    }
  }

  return { 
    params: { 
      persons: arrangement, 
      constraints: constraints.map(toPlain),
      questionType, 
      target: answer 
    }, 
    arrangement, 
    answer, 
    question, 
    trace 
  };
}

export const linearMixedSeatingGenerator: Generator = {
  id: "v.seating.linear_mixed",
  topic: "Seating Arrangement",
  subtopic: "Linear Single Row (Mixed Directions)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, arrangement, answer, question, trace } = generateLinearMixed(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: answer === "North" ? "South" : "North", misconception: "Confused facing direction" },
      { value: arrangement[rng.int(0, arrangement.length - 1)].name, misconception: "Picked random person" },
      { value: String(rng.int(1, arrangement.length)), misconception: "Random position guess" },
      { value: arrangement[rng.int(0, arrangement.length - 1)].name + " faces " + rng.pick(["North", "South"]), misconception: "Combined person and direction guess" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: (params.persons as PersonFacing[]).length <= 6 ? "EASY" : (params.persons as PersonFacing[]).length === 7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 100,
      learningObjective: "Solve linear seating with mixed facing directions (North/South) using positional and facing constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Arrangement: ${arrangement.map(p => `${p.name}(${p.facing})`).join(" ")}. ${trace[trace.length - 1].text}`,
      shortcut: "Track facing directions separately. North-facing persons look right, South-facing look left.",
      alternativeMethod: "Draw two rows mentally: one for North-facing, one for South-facing, then merge.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, this.predictDifficulty(params)),
      a11yDescription: `Linear seating with mixed facing directions. ${(params.persons as PersonFacing[]).length} persons in a row facing North or South. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { persons: PersonFacing[]; constraints: unknown[]; questionType: string };
    let b = -0.2;
    if (p.persons.length >= 8) b += 0.8;
    else if (p.persons.length === 7) b += 0.4;
    b += p.constraints.length * 0.1;
    return Math.max(-1.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { persons: PersonFacing[]; constraints: unknown[]; questionType: string };
      const nCount = p.persons.filter(x => x.facing === "N").length;
      return `seating:linear_mixed:persons=${p.persons.length}:north=${nCount}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Double Row — Facing Each Other (Top faces South, Bottom faces North)
// ============================================================================

function generateDoubleFacing(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  top: string[];
  bottom: string[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(4, 5);
  const topPersons = rng.sample(PERSONS, n);
  const remaining = PERSONS.filter(p => !topPersons.includes(p));
  const bottomPersons = rng.sample(remaining, n);

  const solution = solveDoubleRow(topPersons, bottomPersons, [], rng);
  if (!solution) return generateDoubleFacing(rng);

  const constraints: DoubleRowConstraint[] = [];
  const numConstraints = rng.int(3, 5);
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["facing", "same_side_relative", "diagonal"] as const);
    
    switch (type) {
      case "facing": {
        const col = rng.int(0, n - 1);
        constraints.push({ 
          type: "facing", 
          top: solution.top[col], 
          bottom: solution.bottom[col] 
        });
        break;
      }
      case "same_side_relative": {
        const row = rng.pick(["top", "bottom"]) as "top" | "bottom";
        const arr = row === "top" ? solution.top : solution.bottom;
        const anchor = rng.pick(arr);
        const anchorIdx = arr.indexOf(anchor);
        const direction = rng.pick(["left", "right"]) as Direction;
        const maxOffset = direction === "left" ? anchorIdx : n - 1 - anchorIdx;
        if (maxOffset === 0) { i--; continue; }
        const offset = rng.int(1, maxOffset);
        const target = arr[direction === "left" ? anchorIdx - offset : anchorIdx + offset];
        constraints.push({ 
          type: "same_side_relative", 
          row, 
          anchor, 
          target, 
          offset, 
          direction 
        });
        break;
      }
      case "diagonal": {
        const col = rng.int(0, n - 2);
        constraints.push({ 
          type: "diagonal", 
          top: solution.top[col], 
          bottom: solution.bottom[col + 1] 
        });
        break;
      }
    }
  }

  if (!checkDoubleRowConstraints(solution.top, solution.bottom, constraints)) {
    return generateDoubleFacing(rng);
  }

  const questionType = rng.pick(["facing", "position", "neighbour", "diagonal"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  switch (questionType) {
    case "facing": {
      const col = rng.int(0, n - 1);
      answer = solution.bottom[col];
      question = `Who sits facing ${solution.top[col]}?`;
      trace.push({ text: `Top row (facing South): ${solution.top.join(" ")}` });
      trace.push({ text: `Bottom row (facing North): ${solution.bottom.join(" ")}` });
      trace.push({ text: `${solution.top[col]} at column ${col + 1} faces ${answer}.` });
      break;
    }
    case "position": {
      const row = rng.pick(["top", "bottom"]) as "top" | "bottom";
      const arr = row === "top" ? solution.top : solution.bottom;
      const person = rng.pick(arr);
      const pos = arr.indexOf(person) + 1;
      answer = `${row} row, position ${pos} from left`;
      question = `Where does ${person} sit?`;
      trace.push({ text: `${row === "top" ? "Top" : "Bottom"} row: ${arr.join(" ")}` });
      trace.push({ text: `${person} is at position ${pos} from left in ${row} row.` });
      break;
    }
    case "neighbour": {
      const row = rng.pick(["top", "bottom"]) as "top" | "bottom";
      const arr = row === "top" ? solution.top : solution.bottom;
      const person = rng.pick(arr);
      const idx = arr.indexOf(person);
      const neighbours: string[] = [];
      if (idx > 0) neighbours.push(arr[idx - 1]);
      if (idx < n - 1) neighbours.push(arr[idx + 1]);
      answer = neighbours.join(" and ");
      question = `Who is/are the immediate neighbour(s) of ${person} in the ${row} row?`;
      trace.push({ text: `${row} row: ${arr.join(" ")}` });
      trace.push({ text: `Neighbours of ${person}: ${answer}.` });
      break;
    }
    case "diagonal": {
      const col = rng.int(0, n - 2);
      answer = `${solution.top[col]} and ${solution.bottom[col + 1]} (or ${solution.bottom[col]} and ${solution.top[col + 1]})`;
      question = `Which pair sits diagonally opposite to each other?`;
      trace.push({ text: `Top: ${solution.top.join(" ")}` });
      trace.push({ text: `Bottom: ${solution.bottom.join(" ")}` });
      trace.push({ text: `Diagonal pairs are (${solution.top[0]},${solution.bottom[1]}), (${solution.top[1]},${solution.bottom[0]}), etc.` });
      break;
    }
  }

  return { 
    params: { 
      topRow: solution.top, 
      bottomRow: solution.bottom, 
      constraints: constraints.map(toPlain), 
      questionType, 
      target: answer 
    }, 
    top: solution.top, 
    bottom: solution.bottom, 
    answer, 
    question, 
    trace 
  };
}

export const doubleFacingSeatingGenerator: Generator = {
  id: "v.seating.double_facing",
  topic: "Seating Arrangement",
  subtopic: "Linear Double Row (Facing Each Other)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, top, bottom, answer, question, trace } = generateDoubleFacing(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: top[rng.int(0, top.length - 1)], misconception: "Picked from wrong row" },
      { value: bottom[rng.int(0, bottom.length - 1)], misconception: "Picked from wrong row" },
      { value: `top row, position ${rng.int(1, top.length)}`, misconception: "Wrong row and position" },
      { value: `bottom row, position ${rng.int(1, bottom.length)}`, misconception: "Wrong row and position" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: (params.topRow as string[]).length <= 4 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 120,
      learningObjective: "Solve double-row seating where rows face each other (North-South) using facing, relative, and diagonal constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Top row (faces South): ${top.join(" ")}. Bottom row (faces North): ${bottom.join(" ")}. ${trace[trace.length - 1].text}`,
      shortcut: "Draw two rows facing each other. Column positions align: column 1 top faces column 1 bottom.",
      alternativeMethod: "For facing questions, the column index is the same in both rows.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, this.predictDifficulty(params)),
      a11yDescription: `Double row seating facing each other. ${(params.topRow as string[]).length} persons per row. Top row faces South, bottom faces North. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { topRow: string[]; constraints: unknown[]; questionType: string };
    let b = 0.3;
    b += p.topRow.length * 0.15;
    b += p.constraints.length * 0.1;
    return Math.max(-1, Math.min(2, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { topRow: string[]; constraints: unknown[]; questionType: string };
      return `seating:double_facing:per_row=${p.topRow.length}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Double Row — Same Direction (Both rows face same way)
// ============================================================================

function generateDoubleSame(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  top: string[];
  bottom: string[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(4, 5);
  const topPersons = rng.sample(PERSONS, n);
  const remaining = PERSONS.filter(p => !topPersons.includes(p));
  const bottomPersons = rng.sample(remaining, n);

  const solution = solveDoubleRow(topPersons, bottomPersons, [], rng);
  if (!solution) return generateDoubleSame(rng);

  const constraints: DoubleRowConstraint[] = [];
  const numConstraints = rng.int(3, 5);
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["same_side_relative", "diagonal"] as const);
    
    switch (type) {
      case "same_side_relative": {
        const row = rng.pick(["top", "bottom"]) as "top" | "bottom";
        const arr = row === "top" ? solution.top : solution.bottom;
        const anchor = rng.pick(arr);
        const anchorIdx = arr.indexOf(anchor);
        const direction = rng.pick(["left", "right"]) as Direction;
        const maxOffset = direction === "left" ? anchorIdx : n - 1 - anchorIdx;
        if (maxOffset === 0) { i--; continue; }
        const offset = rng.int(1, maxOffset);
        const target = arr[direction === "left" ? anchorIdx - offset : anchorIdx + offset];
        constraints.push({ type: "same_side_relative", row, anchor, target, offset, direction });
        break;
      }
      case "diagonal": {
        const col = rng.int(0, n - 2);
        constraints.push({ type: "diagonal", top: solution.top[col], bottom: solution.bottom[col + 1] });
        break;
      }
    }
  }

  if (!checkDoubleRowConstraints(solution.top, solution.bottom, constraints)) {
    return generateDoubleSame(rng);
  }

  const questionType = rng.pick(["position", "neighbour", "same_column", "ahead_behind"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  switch (questionType) {
    case "position": {
      const row = rng.pick(["top", "bottom"]) as "top" | "bottom";
      const arr = row === "top" ? solution.top : solution.bottom;
      const person = rng.pick(arr);
      const pos = arr.indexOf(person) + 1;
      answer = `${row} row, position ${pos} from left`;
      question = `Where does ${person} sit?`;
      trace.push({ text: `${row === "top" ? "Top" : "Bottom"} row: ${arr.join(" ")}` });
      trace.push({ text: `${person} is at position ${pos} from left.` });
      break;
    }
    case "neighbour": {
      const row = rng.pick(["top", "bottom"]) as "top" | "bottom";
      const arr = row === "top" ? solution.top : solution.bottom;
      const person = rng.pick(arr);
      const idx = arr.indexOf(person);
      const neighbours: string[] = [];
      if (idx > 0) neighbours.push(arr[idx - 1]);
      if (idx < n - 1) neighbours.push(arr[idx + 1]);
      answer = neighbours.join(" and ");
      question = `Who is/are the immediate neighbour(s) of ${person} in the ${row} row?`;
      trace.push({ text: `${row} row: ${arr.join(" ")}` });
      trace.push({ text: `Neighbours of ${person}: ${answer}.` });
      break;
    }
    case "same_column": {
      const col = rng.int(0, n - 1);
      answer = `${solution.top[col]} (top) and ${solution.bottom[col]} (bottom)`;
      question = `Who sits in the same column (one behind the other)?`;
      trace.push({ text: `Top row: ${solution.top.join(" ")}` });
      trace.push({ text: `Bottom row: ${solution.bottom.join(" ")}` });
      trace.push({ text: `Column ${col + 1}: ${solution.top[col]} (top), ${solution.bottom[col]} (bottom).` });
      break;
    }
    case "ahead_behind": {
      const col = rng.int(0, n - 1);
      const topPerson = solution.top[col];
      const bottomPerson = solution.bottom[col];
      answer = `${topPerson} is directly in front of ${bottomPerson}`;
      question = `Who sits directly in front of ${bottomPerson}?`;
      trace.push({ text: `Top: ${solution.top.join(" ")}` });
      trace.push({ text: `Bottom: ${solution.bottom.join(" ")}` });
      trace.push({ text: `${topPerson} (top) is directly in front of ${bottomPerson} (bottom).` });
      break;
    }
  }

  return { 
    params: { 
      topRow: solution.top, 
      bottomRow: solution.bottom, 
      constraints: constraints.map(toPlain), 
      questionType, 
      target: answer 
    }, 
    top: solution.top, 
    bottom: solution.bottom, 
    answer, 
    question, 
    trace 
  };
}

export const doubleSameSeatingGenerator: Generator = {
  id: "v.seating.double_same",
  topic: "Seating Arrangement",
  subtopic: "Linear Double Row (Same Direction)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, top, bottom, answer, question, trace } = generateDoubleSame(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: `${rng.pick(["top", "bottom"])} row, position ${rng.int(1, top.length)}`, misconception: "Random row and position" },
      { value: top[rng.int(0, top.length - 1)], misconception: "Picked random person from top row" },
      { value: bottom[rng.int(0, bottom.length - 1)], misconception: "Picked random person from bottom row" },
      { value: `${top[rng.int(0, top.length - 1)]} and ${bottom[rng.int(0, bottom.length - 1)]}`, misconception: "Random pair from both rows" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: (params.topRow as string[]).length <= 4 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 120,
      learningObjective: "Solve double-row seating where both rows face the same direction using relative and column constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Top row: ${top.join(" ")}. Bottom row: ${bottom.join(" ")}. ${trace[trace.length - 1].text}`,
      shortcut: "Both rows face same direction → column positions align. 'Ahead' means same column in front row.",
      alternativeMethod: "Number columns 1..N. Each column has two persons (top/bottom).",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, this.predictDifficulty(params)),
      a11yDescription: `Double row seating same direction. ${(params.topRow as string[]).length} persons per row. Both rows face same way. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { topRow: string[]; constraints: unknown[]; questionType: string };
    let b = 0.3;
    b += p.topRow.length * 0.15;
    b += p.constraints.length * 0.1;
    return Math.max(-1, Math.min(2, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { topRow: string[]; constraints: unknown[]; questionType: string };
      return `seating:double_same:per_row=${p.topRow.length}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Circular — All Face Center
// ============================================================================

function generateCircularCenter(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  arrangement: string[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(6, 8);
  const selectedPersons = rng.sample(PERSONS, n);
  
  const arrangement = solveCircular(selectedPersons, [], rng);
  if (!arrangement.length) return generateCircularCenter(rng);

  const constraints: CircularConstraint[] = [];
  const numConstraints = rng.int(3, 5);
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["relative_cw", "relative_ccw", "opposite", "adjacent", "between_cw"] as const);
    
    switch (type) {
      case "relative_cw": {
        const anchor = rng.pick(arrangement);
        const anchorIdx = arrangement.indexOf(anchor);
        const offset = rng.int(1, n - 1);
        const target = arrangement[(anchorIdx + offset) % n];
        constraints.push({ type: "relative_cw", anchor, target, offset });
        break;
      }
      case "relative_ccw": {
        const anchor = rng.pick(arrangement);
        const anchorIdx = arrangement.indexOf(anchor);
        const offset = rng.int(1, n - 1);
        const target = arrangement[(anchorIdx - offset + n) % n];
        constraints.push({ type: "relative_ccw", anchor, target, offset });
        break;
      }
      case "opposite": {
        if (n % 2 !== 0) { i--; continue; }
        const a = rng.pick(arrangement);
        const aIdx = arrangement.indexOf(a);
        const b = arrangement[(aIdx + n / 2) % n];
        constraints.push({ type: "opposite", a, b });
        break;
      }
      case "adjacent": {
        const idx = rng.int(0, n - 1);
        constraints.push({ type: "adjacent", a: arrangement[idx], b: arrangement[(idx + 1) % n] });
        break;
      }
      case "between_cw": {
        if (n < 3) { i--; continue; }
        const midIdx = rng.int(0, n - 1);
        constraints.push({ 
          type: "between_cw", 
          middle: arrangement[midIdx], 
          left: arrangement[(midIdx - 1 + n) % n], 
          right: arrangement[(midIdx + 1) % n] 
        });
        break;
      }
    }
  }

  if (!checkCircularConstraints(arrangement, constraints)) {
    return generateCircularCenter(rng);
  }

  const questionType = rng.pick(["position", "neighbour", "opposite", "between"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  switch (questionType) {
    case "position": {
      const target = rng.pick(arrangement);
      const ref = arrangement[0];
      const targetIdx = arrangement.indexOf(target);
      const refIdx = arrangement.indexOf(ref);
      const pos = (targetIdx - refIdx + n) % n + 1;
      answer = `${pos} positions clockwise from ${ref}`;
      question = `How many positions clockwise from ${ref} does ${target} sit?`;
      trace.push({ text: `Circular arrangement (clockwise): ${arrangement.join(" → ")} → back to ${arrangement[0]}` });
      trace.push({ text: `${ref} is at reference. ${target} is ${pos - 1} steps clockwise from ${ref}.` });
      break;
    }
    case "neighbour": {
      const target = rng.pick(arrangement);
      const idx = arrangement.indexOf(target);
      const left = arrangement[(idx - 1 + n) % n];
      const right = arrangement[(idx + 1) % n];
      answer = `${left} (left/CCW) and ${right} (right/CW)`;
      question = `Who are the immediate neighbours of ${target}?`;
      trace.push({ text: `Clockwise order: ${arrangement.join(" → ")}` });
      trace.push({ text: `${target}'s neighbours: ${left} (counter-clockwise) and ${right} (clockwise).` });
      break;
    }
    case "opposite": {
      if (n % 2 !== 0) return generateCircularCenter(rng);
      const target = rng.pick(arrangement);
      const idx = arrangement.indexOf(target);
      const opposite = arrangement[(idx + n / 2) % n];
      answer = opposite;
      question = `Who sits opposite to ${target}?`;
      trace.push({ text: `Circle of ${n} persons. Opposite = ${n / 2} positions away.` });
      trace.push({ text: `${target} is at position ${idx + 1}, opposite is ${opposite}.` });
      break;
    }
    case "between": {
      if (n < 3) return generateCircularCenter(rng);
      const midIdx = rng.int(0, n - 1);
      const middle = arrangement[midIdx];
      const left = arrangement[(midIdx - 1 + n) % n];
      const right = arrangement[(midIdx + 1) % n];
      answer = `${left} and ${right}`;
      question = `Who sits between ${left} and ${right} (in clockwise order)?`;
      trace.push({ text: `Clockwise: ${arrangement.join(" → ")}` });
      trace.push({ text: `Between ${left} and ${right} is ${middle}.` });
      break;
    }
  }

  return { params: { persons: selectedPersons, constraints: constraints.map(toPlain), questionType, target: answer }, arrangement, answer, question, trace };
}

export const circularCenterSeatingGenerator: Generator = {
  id: "v.seating.circular_center",
  topic: "Seating Arrangement",
  subtopic: "Circular (All Face Center)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, arrangement, answer, question, trace } = generateCircularCenter(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: arrangement[rng.int(0, arrangement.length - 1)], misconception: "Random person from circle" },
      { value: arrangement[(arrangement.indexOf(params.target as string) + 1) % arrangement.length], misconception: "Next person clockwise" },
      { value: arrangement[(arrangement.indexOf(params.target as string) - 1 + arrangement.length) % arrangement.length], misconception: "Next person counter-clockwise" },
      { value: arrangement[rng.int(0, arrangement.length - 1)], misconception: "Another random guess" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: (params.persons as string[]).length <= 6 ? "EASY" : (params.persons as string[]).length === 7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 90,
      learningObjective: "Solve circular seating with all persons facing center using clockwise/counter-clockwise relative constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Clockwise order: ${arrangement.join(" → ")}. ${trace[trace.length - 1].text}`,
      shortcut: "Fix one person as reference (e.g., A at top). Clockwise = right, Counter-clockwise = left.",
      alternativeMethod: "Draw circle with numbered positions. 'A 3rd to right of B' means A = (B + 3) mod N.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, this.predictDifficulty(params)),
      a11yDescription: `Circular seating, all face center. ${(params.persons as string[]).length} persons. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { persons: string[]; constraints: unknown[]; questionType: string };
    let b = -0.3;
    if (p.persons.length >= 8) b += 0.8;
    else if (p.persons.length === 7) b += 0.4;
    b += p.constraints.length * 0.1;
    if (p.questionType === "opposite" && p.persons.length % 2 === 0) b += 0.2;
    return Math.max(-1.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { persons: string[]; constraints: unknown[]; questionType: string };
      return `seating:circular_center:persons=${p.persons.length}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Circular — All Face Outward
// ============================================================================

function generateCircularOutward(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  arrangement: string[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(6, 8);
  const selectedPersons = rng.sample(PERSONS, n);
  
  const facing: FacingDir[] = Array(n).fill("out");
  
  const arrangement = solveCircular(selectedPersons, [], rng);
  if (!arrangement.length) return generateCircularOutward(rng);

  const constraints: CircularConstraint[] = [];
  const numConstraints = rng.int(3, 5);
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["relative_cw", "relative_ccw", "opposite", "adjacent", "between_cw"] as const);
    
    switch (type) {
      case "relative_cw": {
        const anchor = rng.pick(arrangement);
        const anchorIdx = arrangement.indexOf(anchor);
        const offset = rng.int(1, n - 1);
        const target = arrangement[(anchorIdx + offset) % n];
        constraints.push({ type: "relative_cw", anchor, target, offset });
        break;
      }
      case "relative_ccw": {
        const anchor = rng.pick(arrangement);
        const anchorIdx = arrangement.indexOf(anchor);
        const offset = rng.int(1, n - 1);
        const target = arrangement[(anchorIdx - offset + n) % n];
        constraints.push({ type: "relative_ccw", anchor, target, offset });
        break;
      }
      case "opposite": {
        if (n % 2 !== 0) { i--; continue; }
        const a = rng.pick(arrangement);
        const aIdx = arrangement.indexOf(a);
        const b = arrangement[(aIdx + n / 2) % n];
        constraints.push({ type: "opposite", a, b });
        break;
      }
      case "adjacent": {
        const idx = rng.int(0, n - 1);
        constraints.push({ type: "adjacent", a: arrangement[idx], b: arrangement[(idx + 1) % n] });
        break;
      }
      case "between_cw": {
        if (n < 3) { i--; continue; }
        const midIdx = rng.int(0, n - 1);
        constraints.push({ 
          type: "between_cw", 
          middle: arrangement[midIdx], 
          left: arrangement[(midIdx - 1 + n) % n], 
          right: arrangement[(midIdx + 1) % n] 
        });
        break;
      }
    }
  }

  if (!checkCircularConstraints(arrangement, constraints)) {
    return generateCircularOutward(rng);
  }

  const questionType = rng.pick(["position", "neighbour", "opposite", "between", "facing_direction"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  switch (questionType) {
    case "position": {
      const target = rng.pick(arrangement);
      const ref = arrangement[0];
      const targetIdx = arrangement.indexOf(target);
      const refIdx = arrangement.indexOf(ref);
      const pos = (targetIdx - refIdx + n) % n + 1;
      answer = `${pos} positions clockwise from ${ref}`;
      question = `How many positions clockwise from ${ref} does ${target} sit?`;
      trace.push({ text: `Clockwise order: ${arrangement.join(" → ")} (all face outward)` });
      trace.push({ text: `${target} is ${pos - 1} steps clockwise from ${ref}.` });
      break;
    }
    case "neighbour": {
      const target = rng.pick(arrangement);
      const idx = arrangement.indexOf(target);
      const cw = arrangement[(idx + 1) % n];
      const ccw = arrangement[(idx - 1 + n) % n];
      answer = `${cw} (on left) and ${ccw} (on right)`;
      question = `Who sits on the immediate left and right of ${target}? (All face outward)`;
      trace.push({ text: `Clockwise: ${arrangement.join(" → ")}. All face outward.` });
      trace.push({ text: `Facing outward: left = clockwise, right = counter-clockwise.` });
      trace.push({ text: `${target}'s left = ${cw}, right = ${ccw}.` });
      break;
    }
    case "opposite": {
      if (n % 2 !== 0) return generateCircularOutward(rng);
      const target = rng.pick(arrangement);
      const idx = arrangement.indexOf(target);
      const opposite = arrangement[(idx + n / 2) % n];
      answer = opposite;
      question = `Who sits opposite to ${target}?`;
      trace.push({ text: `Circle of ${n}. Opposite = ${n / 2} positions away.` });
      trace.push({ text: `${target} opposite is ${opposite}.` });
      break;
    }
    case "between": {
      if (n < 3) return generateCircularOutward(rng);
      const midIdx = rng.int(0, n - 1);
      const middle = arrangement[midIdx];
      const left = arrangement[(midIdx - 1 + n) % n];
      const right = arrangement[(midIdx + 1) % n];
      answer = `${left} and ${right}`;
      question = `Who sits between ${left} and ${right} (clockwise order)?`;
      trace.push({ text: `Clockwise: ${arrangement.join(" → ")}` });
      trace.push({ text: `Between ${left} and ${right} is ${middle}.` });
      break;
    }
    case "facing_direction": {
      const target = rng.pick(arrangement);
      answer = "Outward";
      question = `Which direction does ${target} face?`;
      trace.push({ text: `All persons face outward.` });
      trace.push({ text: `${target} faces outward.` });
      break;
    }
  }

  return { params: { persons: selectedPersons, facing, constraints: constraints.map(toPlain), questionType, target: answer }, arrangement, answer, question, trace };
}

export const circularOutwardSeatingGenerator: Generator = {
  id: "v.seating.circular_outward",
  topic: "Seating Arrangement",
  subtopic: "Circular (All Face Outward)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, arrangement, answer, question, trace } = generateCircularOutward(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: "Inward", misconception: "Confused facing direction" },
      { value: arrangement[rng.int(0, arrangement.length - 1)], misconception: "Random person" },
      { value: arrangement[(arrangement.indexOf(params.target as string) + 1) % arrangement.length], misconception: "Next clockwise" },
      { value: arrangement[(arrangement.indexOf(params.target as string) - 1 + arrangement.length) % arrangement.length], misconception: "Next counter-clockwise" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: (params.persons as string[]).length <= 6 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 100,
      learningObjective: "Solve circular seating with all persons facing outward — left/right are reversed compared to facing center.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Clockwise: ${arrangement.join(" → ")}. All face outward. ${trace[trace.length - 1].text}`,
      shortcut: "Facing outward: LEFT = clockwise, RIGHT = counter-clockwise. Reverse of facing center.",
      alternativeMethod: "Draw circle, mark directions. For facing out, imagine standing outside looking in.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, this.predictDifficulty(params)),
      a11yDescription: `Circular seating, all face outward. ${(params.persons as string[]).length} persons. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { persons: string[]; constraints: unknown[]; questionType: string };
    let b = 0.2;
    if (p.persons.length >= 8) b += 0.8;
    else if (p.persons.length === 7) b += 0.4;
    b += p.constraints.length * 0.1;
    return Math.max(-1, Math.min(2, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { persons: string[]; constraints: unknown[]; questionType: string };
      return `seating:circular_outward:persons=${p.persons.length}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Circular — Mixed Facing (Some In, Some Out)
// ============================================================================

function generateCircularMixed(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  arrangement: string[];
  facing: FacingDir[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(6, 8);
  const selectedPersons = rng.sample(PERSONS, n);
  
  const facing: FacingDir[] = selectedPersons.map(() => rng.pick(["in", "out"]) as FacingDir);
  // Ensure at least one of each facing direction
  const hasIn = facing.some(f => f === "in");
  const hasOut = facing.some(f => f === "out");
  if (!hasIn) facing[rng.int(0, n - 1)] = "in";
  if (!hasOut) facing[rng.int(0, n - 1)] = "out";
  
  const arrangement = solveCircular(selectedPersons, [], rng);
  if (!arrangement.length) return generateCircularMixed(rng);

  const constraints: CircularConstraint[] = [];
  const numConstraints = rng.int(3, 5);
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["relative_cw", "relative_ccw", "opposite", "adjacent", "between_cw"] as const);
    
    switch (type) {
      case "relative_cw": {
        const anchor = rng.pick(arrangement);
        const anchorIdx = arrangement.indexOf(anchor);
        const offset = rng.int(1, n - 1);
        const target = arrangement[(anchorIdx + offset) % n];
        constraints.push({ type: "relative_cw", anchor, target, offset });
        break;
      }
      case "relative_ccw": {
        const anchor = rng.pick(arrangement);
        const anchorIdx = arrangement.indexOf(anchor);
        const offset = rng.int(1, n - 1);
        const target = arrangement[(anchorIdx - offset + n) % n];
        constraints.push({ type: "relative_ccw", anchor, target, offset });
        break;
      }
      case "opposite": {
        if (n % 2 !== 0) { i--; continue; }
        const a = rng.pick(arrangement);
        const aIdx = arrangement.indexOf(a);
        const b = arrangement[(aIdx + n / 2) % n];
        constraints.push({ type: "opposite", a, b });
        break;
      }
      case "adjacent": {
        const idx = rng.int(0, n - 1);
        constraints.push({ type: "adjacent", a: arrangement[idx], b: arrangement[(idx + 1) % n] });
        break;
      }
      case "between_cw": {
        if (n < 3) { i--; continue; }
        const midIdx = rng.int(0, n - 1);
        constraints.push({ 
          type: "between_cw", 
          middle: arrangement[midIdx], 
          left: arrangement[(midIdx - 1 + n) % n], 
          right: arrangement[(midIdx + 1) % n] 
        });
        break;
      }
    }
  }

  if (!checkCircularConstraints(arrangement, constraints)) {
    return generateCircularMixed(rng);
  }

  const personFacing = new Map<string, FacingDir>();
  arrangement.forEach((p, i) => personFacing.set(p, facing[i]));

  const questionType = rng.pick(["position", "neighbour", "opposite", "between", "facing_direction", "relative_facing"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  switch (questionType) {
    case "position": {
      const target = rng.pick(arrangement);
      const ref = arrangement[0];
      const targetIdx = arrangement.indexOf(target);
      const refIdx = arrangement.indexOf(ref);
      const pos = (targetIdx - refIdx + n) % n + 1;
      answer = `${pos} positions clockwise from ${ref}`;
      question = `How many positions clockwise from ${ref} does ${target} sit?`;
      trace.push({ text: `Clockwise: ${arrangement.join(" → ")}` });
      trace.push({ text: `Facing: ${arrangement.map(p => `${p}(${personFacing.get(p)})`).join(", ")}` });
      trace.push({ text: `${target} is ${pos - 1} steps clockwise from ${ref}.` });
      break;
    }
    case "neighbour": {
      const target = rng.pick(arrangement);
      const idx = arrangement.indexOf(target);
      const cw = arrangement[(idx + 1) % n];
      const ccw = arrangement[(idx - 1 + n) % n];
      const targetFacing = personFacing.get(target)!;
      const left = targetFacing === "in" ? ccw : cw;
      const right = targetFacing === "in" ? cw : ccw;
      answer = `${left} (left) and ${right} (right)`;
      question = `Who sits on the immediate left and right of ${target}? (${target} faces ${targetFacing === "in" ? "center" : "outward"})`;
      trace.push({ text: `Clockwise: ${arrangement.join(" → ")}` });
      trace.push({ text: `${target} faces ${targetFacing}. Left=${left}, Right=${right}.` });
      break;
    }
    case "opposite": {
      if (n % 2 !== 0) return generateCircularMixed(rng);
      const target = rng.pick(arrangement);
      const idx = arrangement.indexOf(target);
      const opposite = arrangement[(idx + n / 2) % n];
      answer = opposite;
      question = `Who sits opposite to ${target}?`;
      trace.push({ text: `Circle of ${n}. Opposite = ${n / 2} positions away.` });
      trace.push({ text: `${target} opposite is ${opposite}.` });
      break;
    }
    case "between": {
      if (n < 3) return generateCircularMixed(rng);
      const midIdx = rng.int(0, n - 1);
      const middle = arrangement[midIdx];
      const left = arrangement[(midIdx - 1 + n) % n];
      const right = arrangement[(midIdx + 1) % n];
      answer = `${left} and ${right}`;
      question = `Who sits between ${left} and ${right} (clockwise order)?`;
      trace.push({ text: `Clockwise: ${arrangement.join(" → ")}` });
      trace.push({ text: `Between ${left} and ${right} is ${middle}.` });
      break;
    }
    case "facing_direction": {
      const target = rng.pick(arrangement);
      answer = personFacing.get(target)! === "in" ? "Center" : "Outward";
      question = `Which direction does ${target} face?`;
      trace.push({ text: `Facing directions: ${arrangement.map(p => `${p}(${personFacing.get(p)})`).join(", ")}` });
      trace.push({ text: `${target} faces ${answer.toLowerCase()}.` });
      break;
    }
    case "relative_facing": {
      const centerPersons = arrangement.filter(p => personFacing.get(p) === "in");
      const outwardPersons = arrangement.filter(p => personFacing.get(p) === "out");
      if (centerPersons.length === 0 || outwardPersons.length === 0) return generateCircularMixed(rng);
      const a = rng.pick(centerPersons);
      const b = rng.pick(outwardPersons);
      const aIdx = arrangement.indexOf(a);
      const leftOfA = arrangement[(aIdx - 1 + n) % n];
      answer = leftOfA;
      question = `${a} faces center and ${b} faces outward. Who sits to the immediate left of ${a}?`;
      trace.push({ text: `Clockwise: ${arrangement.join(" → ")}` });
      trace.push({ text: `${a} faces center → left = counter-clockwise = ${leftOfA}.` });
      break;
    }
  }

  return { params: { persons: selectedPersons, facing, constraints: constraints.map(toPlain), questionType, target: answer }, arrangement, facing, answer, question, trace };
}

export const circularMixedSeatingGenerator: Generator = {
  id: "v.seating.circular_mixed",
  topic: "Seating Arrangement",
  subtopic: "Circular (Mixed Facing)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, arrangement, facing, answer, question, trace } = generateCircularMixed(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: arrangement[rng.int(0, arrangement.length - 1)], misconception: "Random person" },
      { value: answer === "Center" ? "Outward" : "Center", misconception: "Wrong facing direction" },
      { value: arrangement[(arrangement.indexOf(params.target as string) + 1) % arrangement.length], misconception: "Next clockwise" },
      { value: arrangement[(arrangement.indexOf(params.target as string) - 1 + arrangement.length) % arrangement.length], misconception: "Next counter-clockwise" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: (params.persons as string[]).length <= 6 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 120,
      learningObjective: "Solve circular seating with mixed facing directions — each person's left/right depends on their facing direction.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Clockwise: ${arrangement.join(" → ")}. Facing: ${arrangement.map((p, i) => `${p}(${facing[i]})`).join(", ")}. ${trace[trace.length - 1].text}`,
      shortcut: "Track each person's facing individually. Facing center: left=CCW, right=CW. Facing out: left=CW, right=CCW.",
      alternativeMethod: "Draw circle with arrows showing each person's facing. Left/Right is perpendicular to facing.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, this.predictDifficulty(params)),
      a11yDescription: `Circular seating mixed facing. ${(params.persons as string[]).length} persons, some face center some outward. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { persons: string[]; facing: string[]; constraints: unknown[]; questionType: string };
    let b = 0.5;
    if (p.persons.length >= 8) b += 0.8;
    else if (p.persons.length === 7) b += 0.4;
    b += p.constraints.length * 0.1;
    return Math.max(0, Math.min(2.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { persons: string[]; facing: string[]; constraints: unknown[]; questionType: string };
      const inCount = p.facing.filter(f => f === "in").length;
      return `seating:circular_mixed:persons=${p.persons.length}:in=${inCount}:out=${p.persons.length - inCount}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Register all generators
// ============================================================================

registerGenerator(linearSameSeatingGenerator);
registerGenerator(linearMixedSeatingGenerator);
registerGenerator(doubleFacingSeatingGenerator);
registerGenerator(doubleSameSeatingGenerator);
registerGenerator(circularCenterSeatingGenerator);
registerGenerator(circularOutwardSeatingGenerator);
registerGenerator(circularMixedSeatingGenerator);