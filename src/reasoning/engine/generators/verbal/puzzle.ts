// ============================================================================
// Verbal Puzzles — Floor Puzzles (SSC pattern).
// ----------------------------------------------------------------------------
// Algorithm: Build valid assignment first, then derive constraints from it.
// Supports: simple (1 person/floor) and with-flats (2-3 flats per floor).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const PERSONS = ["A", "B", "C", "D", "E", "F", "G", "H", "P", "Q", "R", "S", "T", "U", "V", "W"];

// ============================================================================
// Constraint Types
// ============================================================================

type FloorConstraint =
  | { type: "exact"; person: string; floor: number }
  | { type: "relative"; person: string; refPerson: string; offset: number } // person is offset floors above ref
  | { type: "adjacent"; a: string; b: string }
  | { type: "not_adjacent"; a: string; b: string }
  | { type: "top_bottom"; person: string; position: "top" | "bottom" }
  | { type: "gap"; person: string; floorsAbove: number; floorsBelow: number }
  | { type: "even_odd"; person: string; parity: "even" | "odd" };

type FlatConstraint =
  | { type: "exact"; person: string; floor: number; flat: string }
  | { type: "same_floor"; a: string; b: string }
  | { type: "adjacent_flat"; a: string; b: string } // same floor, adjacent flats
  | { type: "above_below"; upper: string; lower: string } // directly above/below
  | { type: "diagonal"; a: string; b: string } // different floor, different flat
  | { type: "same_flat_different_floor"; a: string; b: string }; // same flat label, different floors

// Helper to convert constraints to plain objects for params storage
function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

// Compute structural hash
function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({
    g: generatorId,
    p: params,
    t: topic,
    s: subtopic,
    d: difficulty.toFixed(2),
  });
}

// ============================================================================
// Solver for Simple Floor Puzzle (1 person per floor)
// ============================================================================

interface FloorAssignment {
  person: string;
  floor: number;
}

function solveSimpleFloor(
  persons: string[],
  constraints: FloorConstraint[],
  rng: GenContext["rng"]
): FloorAssignment[] | null {
  const n = persons.length;
  const floors = Array.from({ length: n }, (_, i) => i + 1); // 1-indexed

  // Quick path: if n > 7, use random sampling
  if (n > 7) {
    for (let attempt = 0; attempt < 10000; attempt++) {
      const assignment = rng.shuffle([...persons]).map((person, i) => ({ person, floor: floors[i] }));
      if (checkSimpleFloorConstraints(assignment, constraints)) return assignment;
    }
    return null;
  }

  // Backtracking for n <= 7
  const result: FloorAssignment[] | null = null;
  const used = new Set<string>();
  const current: FloorAssignment[] = [];

  function backtrack(): boolean {
    if (current.length === n) {
      if (checkSimpleFloorConstraints(current, constraints)) {
        return true;
      }
      return false;
    }

    for (const p of rng.shuffle([...persons])) {
      if (used.has(p)) continue;
      const floor = current.length + 1;
      
      // Quick constraint check
      let ok = true;
      for (const c of constraints) {
        if (c.type === "exact" && c.person === p && c.floor !== floor) { ok = false; break; }
        if (c.type === "top_bottom" && c.person === p) {
          if (c.position === "top" && floor !== n) { ok = false; break; }
          if (c.position === "bottom" && floor !== 1) { ok = false; break; }
        }
        if (c.type === "even_odd" && c.person === p) {
          if (c.parity === "even" && floor % 2 !== 0) { ok = false; break; }
          if (c.parity === "odd" && floor % 2 === 0) { ok = false; break; }
        }
      }
      if (!ok) continue;

      current.push({ person: p, floor });
      used.add(p);
      if (backtrack()) return true;
      current.pop();
      used.delete(p);
    }
    return false;
  }

  if (backtrack()) return current;
  return null;
}

function checkSimpleFloorConstraints(assignment: FloorAssignment[], constraints: FloorConstraint[]): boolean {
  const pos = new Map<string, number>();
  for (const a of assignment) pos.set(a.person, a.floor);
  const n = assignment.length;

  for (const c of constraints) {
    switch (c.type) {
      case "exact":
        if (pos.get(c.person) !== c.floor) return false;
        break;
      case "relative":
        if (pos.get(c.person)! - pos.get(c.refPerson)! !== c.offset) return false;
        break;
      case "adjacent":
        if (Math.abs(pos.get(c.a)! - pos.get(c.b)!) !== 1) return false;
        break;
      case "not_adjacent":
        if (Math.abs(pos.get(c.a)! - pos.get(c.b)!) === 1) return false;
        break;
      case "top_bottom":
        if (c.position === "top" && pos.get(c.person) !== n) return false;
        if (c.position === "bottom" && pos.get(c.person) !== 1) return false;
        break;
      case "gap":
        const p = pos.get(c.person)!;
        if (n - p !== c.floorsAbove) return false;
        if (p - 1 !== c.floorsBelow) return false;
        break;
      case "even_odd":
        const pf = pos.get(c.person)!;
        if (c.parity === "even" && pf % 2 !== 0) return false;
        if (c.parity === "odd" && pf % 2 === 0) return false;
        break;
    }
  }
  return true;
}

// ============================================================================
// Solver for Floor Puzzle with Flats
// ============================================================================

interface FlatAssignment {
  person: string;
  floor: number;
  flat: string;
}

function solveFloorWithFlats(
  persons: string[],
  floors: number,
  flatsPerFloor: 2 | 3,
  constraints: FlatConstraint[],
  rng: GenContext["rng"]
): FlatAssignment[] | null {
  const flatLabels = flatsPerFloor === 2 ? ["A", "B"] : ["A", "B", "C"];
  const totalSlots = floors * flatsPerFloor;
  
  if (persons.length !== totalSlots) return null;

  // Quick path for larger puzzles
  if (totalSlots > 10) {
    for (let attempt = 0; attempt < 10000; attempt++) {
      const shuffled = rng.shuffle([...persons]);
      const assignment: FlatAssignment[] = [];
      for (let i = 0; i < totalSlots; i++) {
        const floor = Math.floor(i / flatsPerFloor) + 1;
        const flat = flatLabels[i % flatsPerFloor];
        assignment.push({ person: shuffled[i], floor, flat });
      }
      if (checkFlatConstraints(assignment, constraints)) return assignment;
    }
    return null;
  }

  // Backtracking
  const result: FlatAssignment[] | null = null;
  const used = new Set<string>();
  const current: FlatAssignment[] = [];

  function backtrack(): boolean {
    if (current.length === totalSlots) {
      if (checkFlatConstraints(current, constraints)) return true;
      return false;
    }

    const floor = Math.floor(current.length / flatsPerFloor) + 1;
    const flat = flatLabels[current.length % flatsPerFloor];

    for (const p of rng.shuffle([...persons])) {
      if (used.has(p)) continue;
      
      let ok = true;
      for (const c of constraints) {
        if (c.type === "exact" && c.person === p && (c.floor !== floor || c.flat !== flat)) { ok = false; break; }
      }
      if (!ok) continue;

      current.push({ person: p, floor, flat });
      used.add(p);
      if (backtrack()) return true;
      current.pop();
      used.delete(p);
    }
    return false;
  }

  if (backtrack()) return current;
  return null;
}

function checkFlatConstraints(assignment: FlatAssignment[], constraints: FlatConstraint[]): boolean {
  const pos = new Map<string, { floor: number; flat: string }>();
  for (const a of assignment) pos.set(a.person, { floor: a.floor, flat: a.flat });

  for (const c of constraints) {
    switch (c.type) {
      case "exact":
        if (pos.get(c.person)?.floor !== c.floor || pos.get(c.person)?.flat !== c.flat) return false;
        break;
      case "same_floor":
        if (pos.get(c.a)?.floor !== pos.get(c.b)?.floor) return false;
        break;
      case "adjacent_flat":
        const pa = pos.get(c.a);
        const pb = pos.get(c.b);
        if (!pa || !pb || pa.floor !== pb.floor) return false;
        const flats = ["A", "B", "C"];
        if (Math.abs(flats.indexOf(pa.flat) - flats.indexOf(pb.flat)) !== 1) return false;
        break;
      case "above_below":
        const upper = pos.get(c.upper);
        const lower = pos.get(c.lower);
        if (!upper || !lower) return false;
        if (upper.floor !== lower.floor + 1) return false;
        if (upper.flat !== lower.flat) return false;
        break;
      case "diagonal":
        const da = pos.get(c.a);
        const db = pos.get(c.b);
        if (!da || !db) return false;
        if (da.floor === db.floor || da.flat === db.flat) return false;
        break;
      case "same_flat_different_floor":
        const sa = pos.get(c.a);
        const sb = pos.get(c.b);
        if (!sa || !sb) return false;
        if (sa.flat !== sb.flat || sa.floor === sb.floor) return false;
        break;
    }
  }
  return true;
}

// ============================================================================
// Floor Puzzle — Simple (1 person per floor)
// ============================================================================

function generateFloorSimple(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  assignment: FloorAssignment[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const n = rng.int(4, 8); // 4-8 floors
  const selectedPersons = rng.sample(PERSONS, n);
  
  // Generate valid assignment first
  let assignment: FloorAssignment[] | null = null;
  let constraints: FloorConstraint[] = [];
  
  // Build constraints from a valid assignment
  const baseAssignment = selectedPersons.map((person, i) => ({ person, floor: i + 1 }));
  const shuffledAssignment = rng.shuffle([...baseAssignment]);
  
  // Generate constraints based on the assignment
  const numConstraints = rng.int(3, 5);
  const constraintPool: FloorConstraint[] = [];
  
  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["exact", "relative", "adjacent", "not_adjacent", "top_bottom", "gap", "even_odd"] as const);
    
    switch (type) {
      case "exact": {
        const a = rng.pick(shuffledAssignment);
        constraintPool.push({ type: "exact", person: a.person, floor: a.floor });
        break;
      }
      case "relative": {
        const a = rng.pick(shuffledAssignment);
        const b = rng.pick(shuffledAssignment.filter(x => x !== a));
        const offset = a.floor - b.floor;
        if (offset !== 0) {
          constraintPool.push({ type: "relative", person: a.person, refPerson: b.person, offset });
        }
        break;
      }
      case "adjacent": {
        const a = rng.pick(shuffledAssignment);
        const b = shuffledAssignment.find(x => Math.abs(x.floor - a.floor) === 1);
        if (b) constraintPool.push({ type: "adjacent", a: a.person, b: b.person });
        break;
      }
      case "not_adjacent": {
        const a = rng.pick(shuffledAssignment);
        const b = rng.pick(shuffledAssignment.filter(x => Math.abs(x.floor - a.floor) !== 1));
        constraintPool.push({ type: "not_adjacent", a: a.person, b: b.person });
        break;
      }
      case "top_bottom": {
        const a = rng.pick(shuffledAssignment);
        const position = a.floor === n ? "top" : a.floor === 1 ? "bottom" : rng.pick(["top", "bottom"]) as "top" | "bottom";
        constraintPool.push({ type: "top_bottom", person: a.person, position });
        break;
      }
      case "gap": {
        const a = rng.pick(shuffledAssignment);
        constraintPool.push({ 
          type: "gap", 
          person: a.person, 
          floorsAbove: n - a.floor, 
          floorsBelow: a.floor - 1 
        });
        break;
      }
      case "even_odd": {
        const a = rng.pick(shuffledAssignment);
        constraintPool.push({ 
          type: "even_odd", 
          person: a.person, 
          parity: a.floor % 2 === 0 ? "even" : "odd" 
        });
        break;
      }
    }
  }
  
  // Verify and solve
  assignment = solveSimpleFloor(selectedPersons, constraintPool, rng);
  if (!assignment) return generateFloorSimple(rng);
  constraints = constraintPool;

  // Formulate question
  const questionType = rng.pick(["floor_of", "person_on", "between_floors", "adjacent"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  trace.push({ text: `There are ${n} floors numbered 1 to ${n}. Each floor has exactly one person.` });
  trace.push({ text: `Constraints: ${constraints.map(c => describeFloorConstraint(c)).join("; ")}.` });

  switch (questionType) {
    case "floor_of": {
      const target = rng.pick(assignment);
      answer = `Floor ${target.floor}`;
      question = `On which floor does ${target.person} live?`;
      trace.push({ text: `${target.person} lives on floor ${target.floor}.` });
      break;
    }
    case "person_on": {
      const floor = rng.int(1, n);
      const target = assignment.find(a => a.floor === floor)!;
      answer = target.person;
      question = `Who lives on floor ${floor}?`;
      trace.push({ text: `Floor ${floor} is occupied by ${target.person}.` });
      break;
    }
    case "between_floors": {
      if (n < 3) return generateFloorSimple(rng);
      const f1 = rng.int(1, n - 1);
      const f2 = rng.int(f1 + 1, n);
      const between = assignment.filter(a => a.floor > f1 && a.floor < f2);
      answer = between.length === 1 ? between[0].person : between.map(x => x.person).join(", ");
      question = `Who lives between floor ${f1} and floor ${f2}?`;
      trace.push({ text: `Floors between ${f1} and ${f2}: ${between.map(x => `${x.person} on ${x.floor}`).join(", ")}.` });
      break;
    }
    case "adjacent": {
      const target = rng.pick(assignment);
      const neighbours = assignment.filter(a => Math.abs(a.floor - target.floor) === 1);
      answer = neighbours.map(x => x.person).join(" and ");
      question = `Who lives on the floor immediately above or below ${target.person}?`;
      trace.push({ text: `${target.person} is on floor ${target.floor}. Neighbours: ${neighbours.map(x => x.person).join(", ")}.` });
      break;
    }
  }

  return {
    params: {
      persons: selectedPersons,
      floors: n,
      constraints: constraints.map(toPlain),
      questionType,
      target: answer,
    },
    assignment,
    answer,
    question,
    trace,
  };
}

function describeFloorConstraint(c: FloorConstraint): string {
  switch (c.type) {
    case "exact": return `${c.person} on floor ${c.floor}`;
    case "relative": return `${c.person} is ${c.offset > 0 ? c.offset : Math.abs(c.offset)} floor${Math.abs(c.offset) > 1 ? "s" : ""} ${c.offset > 0 ? "above" : "below"} ${c.refPerson}`;
    case "adjacent": return `${c.a} and ${c.b} on adjacent floors`;
    case "not_adjacent": return `${c.a} and ${c.b} not adjacent`;
    case "top_bottom": return `${c.person} on ${c.position} floor`;
    case "gap": return `${c.person} has ${c.floorsAbove} above and ${c.floorsBelow} below`;
    case "even_odd": return `${c.person} on ${c.parity} floor`;
  }
}

export const floorSimplePuzzleGenerator: Generator = {
  id: "v.puzzle.floor_simple",
  topic: "Floor Puzzle",
  subtopic: "Simple (1 per Floor)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, assignment, answer, question, trace } = generateFloorSimple(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: String(rng.int(1, params.floors as number)), misconception: "Random floor guess" },
      { value: (params.persons as string[])[rng.int(0, (params.persons as string[]).length - 1)], misconception: "Random person guess" },
      { value: `Floor ${rng.int(1, params.floors as number)}`, misconception: "Wrong floor number" },
      { value: "Cannot be determined", misconception: "Insufficient information assumption" },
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
      level: difficulty < -0.5 ? "EASY" : difficulty < 0.5 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 120,
      learningObjective: "Solve floor-based puzzles with one person per floor using relative and absolute position constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Draw a vertical column of floors. Place definite positions first (exact, top/bottom). Then use relative clues.",
      alternativeMethod: "Make a table: Floor | Person. Fill in from constraints.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Floor puzzle with ${params.floors} floors and ${(params.persons as string[]).length} persons. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { floors: number; constraints: unknown[]; questionType: string };
    let b = -0.5;
    b += (p.floors - 4) * 0.15;
    b += p.constraints.length * 0.1;
    if (p.questionType === "between_floors") b += 0.2;
    return Math.max(-1.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { floors: number; constraints: unknown[]; questionType: string };
      return `puzzle:floor_simple:floors=${p.floors}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Floor Puzzle — With Flats (2-3 flats per floor)
// ============================================================================

function generateFloorFlats(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  assignment: FlatAssignment[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const floors = rng.int(3, 5);
  const flatsPerFloor = rng.pick([2, 3] as const);
  const totalPersons = floors * flatsPerFloor;
  const selectedPersons = rng.sample(PERSONS, totalPersons);
  const flatLabels = flatsPerFloor === 2 ? ["A", "B"] : ["A", "B", "C"];

  // Generate valid assignment
  let assignment: FlatAssignment[] | null = null;
  let constraints: FlatConstraint[] = [];

  const baseAssignment: FlatAssignment[] = [];
  for (let f = 1; f <= floors; f++) {
    for (let i = 0; i < flatsPerFloor; i++) {
      baseAssignment.push({
        person: selectedPersons[(f - 1) * flatsPerFloor + i],
        floor: f,
        flat: flatLabels[i],
      });
    }
  }
  const shuffledAssignment = rng.shuffle([...baseAssignment]);

  // Generate constraints from assignment
  const numConstraints = rng.int(3, 5);
  const constraintPool: FlatConstraint[] = [];

  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["exact", "same_floor", "adjacent_flat", "above_below", "diagonal", "same_flat_different_floor"] as const);
    
    switch (type) {
      case "exact": {
        const a = rng.pick(shuffledAssignment);
        constraintPool.push({ type: "exact", person: a.person, floor: a.floor, flat: a.flat });
        break;
      }
      case "same_floor": {
        const a = rng.pick(shuffledAssignment);
        const b = rng.pick(shuffledAssignment.filter(x => x.floor === a.floor && x.person !== a.person));
        constraintPool.push({ type: "same_floor", a: a.person, b: b.person });
        break;
      }
      case "adjacent_flat": {
        const a = rng.pick(shuffledAssignment);
        const b = shuffledAssignment.find(x => x.floor === a.floor && 
          Math.abs(flatLabels.indexOf(x.flat) - flatLabels.indexOf(a.flat)) === 1);
        if (b) constraintPool.push({ type: "adjacent_flat", a: a.person, b: b.person });
        break;
      }
      case "above_below": {
        if (floors < 2) continue;
        const a = rng.pick(shuffledAssignment.filter(x => x.floor < floors));
        const b = shuffledAssignment.find(x => x.floor === a.floor + 1 && x.flat === a.flat);
        if (b) constraintPool.push({ type: "above_below", upper: b.person, lower: a.person });
        break;
      }
      case "diagonal": {
        const a = rng.pick(shuffledAssignment);
        const b = shuffledAssignment.find(x => x.floor !== a.floor && x.flat !== a.flat);
        if (b) constraintPool.push({ type: "diagonal", a: a.person, b: b.person });
        break;
      }
      case "same_flat_different_floor": {
        if (floors < 2) continue;
        const a = rng.pick(shuffledAssignment);
        const b = shuffledAssignment.find(x => x.flat === a.flat && x.floor !== a.floor);
        if (b) constraintPool.push({ type: "same_flat_different_floor", a: a.person, b: b.person });
        break;
      }
    }
  }

  assignment = solveFloorWithFlats(selectedPersons, floors, flatsPerFloor, constraintPool, rng);
  if (!assignment) return generateFloorFlats(rng);
  constraints = constraintPool;

  // Formulate question
  const questionType = rng.pick(["floor_flat_of", "person_on_floor_flat", "same_floor", "adjacent_flat", "above_below", "diagonal"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  trace.push({ text: `Building has ${floors} floors, ${flatsPerFloor} flats per floor (${flatLabels.join(", ")}). Total ${totalPersons} persons.` });
  trace.push({ text: `Constraints: ${constraints.map(c => describeFlatConstraint(c, flatLabels)).join("; ")}.` });

  switch (questionType) {
    case "floor_flat_of": {
      const target = rng.pick(assignment);
      answer = `Floor ${target.floor}, Flat ${target.flat}`;
      question = `Where does ${target.person} live (floor and flat)?`;
      trace.push({ text: `${target.person} lives on floor ${target.floor}, flat ${target.flat}.` });
      break;
    }
    case "person_on_floor_flat": {
      const floor = rng.int(1, floors);
      const flat = rng.pick(flatLabels);
      const target = assignment.find(a => a.floor === floor && a.flat === flat)!;
      answer = target.person;
      question = `Who lives on floor ${floor}, flat ${flat}?`;
      trace.push({ text: `Floor ${floor}, flat ${flat} is occupied by ${target.person}.` });
      break;
    }
    case "same_floor": {
      const a = rng.pick(assignment);
      const sameFloor = assignment.filter(x => x.floor === a.floor && x.person !== a.person);
      answer = sameFloor.map(x => x.person).join(", ");
      question = `Who lives on the same floor as ${a.person}?`;
      trace.push({ text: `${a.person} is on floor ${a.floor}. Others on floor ${a.floor}: ${sameFloor.map(x => x.person).join(", ")}.` });
      break;
    }
    case "adjacent_flat": {
      const a = rng.pick(assignment);
      const adj = assignment.find(x => x.floor === a.floor && 
        Math.abs(flatLabels.indexOf(x.flat) - flatLabels.indexOf(a.flat)) === 1);
      if (!adj) return generateFloorFlats(rng);
      answer = `${adj.person} (Flat ${adj.flat})`;
      question = `Who lives in the adjacent flat to ${a.person} on the same floor?`;
      trace.push({ text: `${a.person} is in flat ${a.flat} on floor ${a.floor}. Adjacent flat is ${adj.flat} occupied by ${adj.person}.` });
      break;
    }
    case "above_below": {
      if (floors < 2) return generateFloorFlats(rng);
      const a = rng.pick(assignment.filter(x => x.floor < floors));
      const above = assignment.find(x => x.floor === a.floor + 1 && x.flat === a.flat);
      if (!above) return generateFloorFlats(rng);
      answer = `${above.person} (Floor ${above.floor}, Flat ${above.flat})`;
      question = `Who lives directly above ${a.person}?`;
      trace.push({ text: `${a.person} is on floor ${a.floor}, flat ${a.flat}. Directly above is ${above.person} on floor ${above.floor}.` });
      break;
    }
    case "diagonal": {
      const a = rng.pick(assignment);
      const diag = assignment.find(x => x.floor !== a.floor && x.flat !== a.flat);
      if (!diag) return generateFloorFlats(rng);
      answer = `${diag.person} (Floor ${diag.floor}, Flat ${diag.flat})`;
      question = `Who lives diagonally opposite to ${a.person} (different floor, different flat)?`;
      trace.push({ text: `${a.person} is on floor ${a.floor}, flat ${a.flat}. Diagonally opposite is ${diag.person} on floor ${diag.floor}, flat ${diag.flat}.` });
      break;
    }
  }

  return {
    params: {
      persons: selectedPersons,
      floors,
      flatsPerFloor,
      constraints: constraints.map(toPlain),
      questionType,
      target: answer,
    },
    assignment,
    answer,
    question,
    trace,
  };
}

function describeFlatConstraint(c: FlatConstraint, flatLabels: string[]): string {
  switch (c.type) {
    case "exact": return `${c.person} on floor ${c.floor} flat ${c.flat}`;
    case "same_floor": return `${c.a} and ${c.b} on same floor`;
    case "adjacent_flat": return `${c.a} and ${c.b} in adjacent flats same floor`;
    case "above_below": return `${c.upper} directly above ${c.lower}`;
    case "diagonal": return `${c.a} and ${c.b} diagonal (diff floor, diff flat)`;
    case "same_flat_different_floor": return `${c.a} and ${c.b} same flat diff floors`;
  }
}

export const floorFlatsPuzzleGenerator: Generator = {
  id: "v.puzzle.floor_flats",
  topic: "Floor Puzzle",
  subtopic: "With Flats (2-3 per Floor)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, assignment, answer, question, trace } = generateFloorFlats(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: `Floor ${rng.int(1, params.floors as number)}, Flat ${rng.pick((params.flatsPerFloor === 2 ? ["A", "B"] : ["A", "B", "C"]))}`, misconception: "Random floor/flat" },
      { value: (params.persons as string[])[rng.int(0, (params.persons as string[]).length - 1)], misconception: "Random person" },
      { value: "Cannot be determined", misconception: "Insufficient information assumption" },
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
      level: difficulty < -0.5 ? "EASY" : difficulty < 0.5 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 150,
      learningObjective: "Solve multi-dimensional floor puzzles with flats per floor using exact, relative, and spatial constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Draw a grid: floors as rows, flats as columns. Place definite positions first. Adjacent = same row, next column. Above/below = same column, adjacent row.",
      alternativeMethod: "Table with columns: Person | Floor | Flat. Fill systematically.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Floor puzzle with ${params.floors} floors and ${params.flatsPerFloor} flats per floor. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { floors: number; flatsPerFloor: 2 | 3; constraints: unknown[]; questionType: string };
    let b = 0.2;
    b += (p.floors - 3) * 0.2;
    b += (p.flatsPerFloor - 2) * 0.3;
    b += p.constraints.length * 0.1;
    if (["above_below", "diagonal"].includes(p.questionType)) b += 0.2;
    return Math.max(-1, Math.min(2, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { floors: number; flatsPerFloor: 2 | 3; constraints: unknown[]; questionType: string };
      return `puzzle:floor_flats:floors=${p.floors}:flats=${p.flatsPerFloor}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Register Generators
// ============================================================================

registerGenerator(floorSimplePuzzleGenerator);
registerGenerator(floorFlatsPuzzleGenerator);