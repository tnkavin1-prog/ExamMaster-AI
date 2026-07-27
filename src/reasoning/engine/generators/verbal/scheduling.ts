// ============================================================================
// Verbal Scheduling / Calendar Puzzles (SSC pattern).
// ----------------------------------------------------------------------------
// Days × Time slots grid. Constraints fix person-day-slot assignments.
// Algorithm: Build valid schedule first, derive constraints, formulate question.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const PERSONS = ["A", "B", "C", "D", "E", "F", "G", "H", "P", "Q", "R", "S", "T", "U", "V", "W"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIME_SLOTS = ["9am", "11am", "2pm", "4pm"];

// ============================================================================
// Constraint Types
// ============================================================================

type ScheduleConstraint =
  | { type: "exact"; person: string; day: string; slot: string }
  | { type: "same_day"; a: string; b: string }
  | { type: "same_slot"; a: string; b: string }
  | { type: "before_after"; first: string; second: string; sameDay?: boolean }
  | { type: "not_same_day"; a: string; b: string }
  | { type: "not_same_slot"; a: string; b: string }
  | { type: "day_range"; person: string; startDay: string; endDay: string }
  | { type: "slot_range"; person: string; startSlot: string; endSlot: string };

// ============================================================================
// Helpers
// ============================================================================

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// Solve scheduling puzzle
interface ScheduleEntry {
  person: string;
  day: string;
  slot: string;
}

function solveScheduling(
  persons: string[],
  days: string[],
  slots: string[],
  constraints: ScheduleConstraint[],
  rng: GenContext["rng"]
): ScheduleEntry[] | null {
  const totalSlots = days.length * slots.length;
  
  if (persons.length > totalSlots) return null;
  
  // Quick path for larger problems
  if (totalSlots > 12) {
    for (let attempt = 0; attempt < 20000; attempt++) {
      const entry: ScheduleEntry[] = [];
      const shuffled = rng.shuffle([...persons]);
      const allSlots = days.flatMap(d => slots.map(s => ({ day: d, slot: s })));
      const shuffledSlots = rng.shuffle(allSlots);
      
      for (let i = 0; i < persons.length; i++) {
        entry.push({ person: shuffled[i], day: shuffledSlots[i].day, slot: shuffledSlots[i].slot });
      }
      if (checkScheduleConstraints(entry, constraints)) return entry;
    }
    return null;
  }

  // Backtracking
  const allSlots = days.flatMap(d => slots.map(s => ({ day: d, slot: s })));
  const used = new Set<string>();
  const current: ScheduleEntry[] = [];

  function backtrack(): boolean {
    if (current.length === persons.length) {
      if (checkScheduleConstraints(current, constraints)) return true;
      return false;
    }

    const person = persons[current.length];
    
    for (const slotInfo of rng.shuffle([...allSlots])) {
      const key = `${slotInfo.day}|${slotInfo.slot}`;
      if (used.has(key)) continue;

      // Quick constraint checks
      let ok = true;
      for (const c of constraints) {
        if (c.type === "exact" && c.person === person && (c.day !== slotInfo.day || c.slot !== slotInfo.slot)) { ok = false; break; }
      }
      if (!ok) continue;

      current.push({ person, day: slotInfo.day, slot: slotInfo.slot });
      used.add(key);
      if (backtrack()) return true;
      current.pop();
      used.delete(key);
    }
    return false;
  }

  if (backtrack()) return current;
  return null;
}

function checkScheduleConstraints(entry: ScheduleEntry[], constraints: ScheduleConstraint[]): boolean {
  const pos = new Map<string, { day: string; slot: string }>();
  for (const e of entry) pos.set(e.person, { day: e.day, slot: e.slot });

  for (const c of constraints) {
    switch (c.type) {
      case "exact":
        if (pos.get(c.person)?.day !== c.day || pos.get(c.person)?.slot !== c.slot) return false;
        break;
      case "same_day":
        if (pos.get(c.a)?.day !== pos.get(c.b)?.day) return false;
        break;
      case "same_slot":
        if (pos.get(c.a)?.slot !== pos.get(c.b)?.slot) return false;
        break;
      case "before_after": {
        const first = pos.get(c.first);
        const second = pos.get(c.second);
        if (!first || !second) return false;
        const dayOrder = DAYS.indexOf(first.day) - DAYS.indexOf(second.day);
        const slotOrder = TIME_SLOTS.indexOf(first.slot) - TIME_SLOTS.indexOf(second.slot);
        
        if (c.sameDay) {
          if (dayOrder !== 0) return false;
          if (slotOrder >= 0) return false; // first must be before second
        } else {
          if (dayOrder > 0) return false;
          if (dayOrder === 0 && slotOrder >= 0) return false;
        }
        break;
      }
      case "not_same_day":
        if (pos.get(c.a)?.day === pos.get(c.b)?.day) return false;
        break;
      case "not_same_slot":
        if (pos.get(c.a)?.slot === pos.get(c.b)?.slot) return false;
        break;
      case "day_range": {
        const p = pos.get(c.person);
        if (!p) return false;
        const start = DAYS.indexOf(c.startDay);
        const end = DAYS.indexOf(c.endDay);
        const d = DAYS.indexOf(p.day);
        if (d < start || d > end) return false;
        break;
      }
      case "slot_range": {
        const p = pos.get(c.person);
        if (!p) return false;
        const start = TIME_SLOTS.indexOf(c.startSlot);
        const end = TIME_SLOTS.indexOf(c.endSlot);
        const s = TIME_SLOTS.indexOf(p.slot);
        if (s < start || s > end) return false;
        break;
      }
    }
  }
  return true;
}

function describeConstraint(c: ScheduleConstraint): string {
  switch (c.type) {
    case "exact": return `${c.person} on ${c.day} at ${c.slot}`;
    case "same_day": return `${c.a} and ${c.b} same day`;
    case "same_slot": return `${c.a} and ${c.b} same time`;
    case "before_after": return `${c.first} before ${c.second}${c.sameDay ? " same day" : ""}`;
    case "not_same_day": return `${c.a} and ${c.b} different days`;
    case "not_same_slot": return `${c.a} and ${c.b} different times`;
    case "day_range": return `${c.person} between ${c.startDay}-${c.endDay}`;
    case "slot_range": return `${c.person} between ${c.startSlot}-${c.endSlot}`;
  }
}

// ============================================================================
// Scheduling — Timeline (Days × Time slots)
// ============================================================================

function generateScheduling(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  schedule: ScheduleEntry[];
  answer: string;
  question: string;
  trace: Step[];
} {
  const numDays = rng.int(4, 6); // 4-6 days
  const numSlots = rng.int(3, 4); // 3-4 time slots
  const selectedDays = DAYS.slice(0, numDays);
  const selectedSlots = TIME_SLOTS.slice(0, numSlots);
  const totalSlots = numDays * numSlots;
  const maxPersons = Math.min(totalSlots, PERSONS.length);
  const numPersons = rng.int(Math.max(4, Math.min(totalSlots - 2, maxPersons)), maxPersons);
  const selectedPersons = rng.sample(PERSONS, numPersons);

  // Build constraints from a valid schedule
  let schedule: ScheduleEntry[] | null = null;
  let constraints: ScheduleConstraint[] = [];

  // Generate base valid schedule
  const allSlots = selectedDays.flatMap(d => selectedSlots.map(s => ({ day: d, slot: s })));
  const baseSchedule = rng.shuffle([...allSlots]).slice(0, numPersons).map((s, i) => ({
    person: selectedPersons[i],
    day: s.day,
    slot: s.slot,
  }));

  // Generate constraints from the base schedule
  const numConstraints = rng.int(3, 5);
  const constraintPool: ScheduleConstraint[] = [];

  for (let i = 0; i < numConstraints; i++) {
    const type = rng.pick(["exact", "same_day", "same_slot", "before_after", "not_same_day", "not_same_slot", "day_range", "slot_range"] as const);
    
    switch (type) {
      case "exact": {
        const e = rng.pick(baseSchedule);
        constraintPool.push({ type: "exact", person: e.person, day: e.day, slot: e.slot });
        break;
      }
      case "same_day": {
        const a = rng.pick(baseSchedule);
        const sd = baseSchedule.filter(x => x.day === a.day && x.person !== a.person);
        if (sd.length > 0) constraintPool.push({ type: "same_day", a: a.person, b: rng.pick(sd).person });
        break;
      }
      case "same_slot": {
        const a = rng.pick(baseSchedule);
        const ss = baseSchedule.filter(x => x.slot === a.slot && x.person !== a.person);
        if (ss.length > 0) constraintPool.push({ type: "same_slot", a: a.person, b: rng.pick(ss).person });
        break;
      }
      case "before_after": {
        const a = rng.pick(baseSchedule);
        const ba = baseSchedule.filter(x => x.person !== a.person);
        if (ba.length === 0) break;
        const b = rng.pick(ba);
        const aIdx = DAYS.indexOf(a.day) * selectedSlots.length + selectedSlots.indexOf(a.slot);
        const bIdx = DAYS.indexOf(b.day) * selectedSlots.length + selectedSlots.indexOf(b.slot);
        const sameDay = a.day === b.day;
        if (aIdx < bIdx) {
          constraintPool.push({ type: "before_after", first: a.person, second: b.person, sameDay });
        } else {
          constraintPool.push({ type: "before_after", first: b.person, second: a.person, sameDay });
        }
        break;
      }
      case "not_same_day": {
        const a = rng.pick(baseSchedule);
        const nd = baseSchedule.filter(x => x.day !== a.day && x.person !== a.person);
        if (nd.length > 0) constraintPool.push({ type: "not_same_day", a: a.person, b: rng.pick(nd).person });
        break;
      }
      case "not_same_slot": {
        const a = rng.pick(baseSchedule);
        const ns = baseSchedule.filter(x => x.slot !== a.slot && x.person !== a.person);
        if (ns.length > 0) constraintPool.push({ type: "not_same_slot", a: a.person, b: rng.pick(ns).person });
        break;
      }
      case "day_range": {
        const a = rng.pick(baseSchedule);
        const dayIdx = DAYS.indexOf(a.day);
        const start = Math.max(0, dayIdx - rng.int(0, 2));
        const end = Math.min(selectedDays.length - 1, dayIdx + rng.int(0, 2));
        if (start < end) {
          constraintPool.push({ type: "day_range", person: a.person, startDay: selectedDays[start], endDay: selectedDays[end] });
        }
        break;
      }
      case "slot_range": {
        const a = rng.pick(baseSchedule);
        const slotIdx = selectedSlots.indexOf(a.slot);
        const start = Math.max(0, slotIdx - rng.int(0, 1));
        const end = Math.min(selectedSlots.length - 1, slotIdx + rng.int(0, 1));
        if (start < end) {
          constraintPool.push({ type: "slot_range", person: a.person, startSlot: selectedSlots[start], endSlot: selectedSlots[end] });
        }
        break;
      }
    }
  }

  schedule = solveScheduling(selectedPersons, selectedDays, selectedSlots, constraintPool, rng);
  if (!schedule) return generateScheduling(rng);
  constraints = constraintPool;

  // Formulate question
  const questionType = rng.pick(["day_slot_of", "person_at", "same_day", "same_slot", "before_after", "count_on_day"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  trace.push({ text: `Schedule: ${numDays} days (${selectedDays.join(", ")}) × ${numSlots} slots (${selectedSlots.join(", ")}). ${numPersons} persons.` });
  trace.push({ text: `Constraints: ${constraints.map(describeConstraint).join("; ")}.` });

  switch (questionType) {
    case "day_slot_of": {
      const target = rng.pick(schedule);
      answer = `${target.day} at ${target.slot}`;
      question = `When does ${target.person} have their appointment?`;
      trace.push({ text: `${target.person} is scheduled on ${target.day} at ${target.slot}.` });
      break;
    }
    case "person_at": {
      const day = rng.pick(selectedDays);
      const slot = rng.pick(selectedSlots);
      const target = schedule.find(e => e.day === day && e.slot === slot);
      if (!target) return generateScheduling(rng);
      answer = target.person;
      question = `Who has an appointment on ${day} at ${slot}?`;
      trace.push({ text: `${day} at ${slot} is occupied by ${target.person}.` });
      break;
    }
    case "same_day": {
      const a = rng.pick(schedule);
      const sameDay = schedule.filter(e => e.day === a.day && e.person !== a.person);
      if (sameDay.length === 0) return generateScheduling(rng);
      answer = sameDay.map(e => e.person).join(", ");
      question = `Who has an appointment on the same day as ${a.person}?`;
      trace.push({ text: `${a.person} is on ${a.day}. Others on ${a.day}: ${sameDay.map(e => e.person).join(", ")}.` });
      break;
    }
    case "same_slot": {
      const a = rng.pick(schedule);
      const sameSlot = schedule.filter(e => e.slot === a.slot && e.person !== a.person);
      if (sameSlot.length === 0) return generateScheduling(rng);
      answer = sameSlot.map(e => `${e.person} (${e.day})`).join(", ");
      question = `Who has an appointment at the same time (${a.slot}) as ${a.person}?`;
      trace.push({ text: `${a.person} is at ${a.slot} on ${a.day}. Others at ${a.slot}: ${sameSlot.map(e => `${e.person} (${e.day})`).join(", ")}.` });
      break;
    }
    case "before_after": {
      const a = rng.pick(schedule);
      const after = schedule.filter(e => {
        const aIdx = DAYS.indexOf(a.day) * selectedSlots.length + selectedSlots.indexOf(a.slot);
        const eIdx = DAYS.indexOf(e.day) * selectedSlots.length + selectedSlots.indexOf(e.slot);
        return eIdx > aIdx && e.person !== a.person;
      });
      if (after.length === 0) return generateScheduling(rng);
      const next = after.reduce((min, e) => {
        const minIdx = DAYS.indexOf(min.day) * selectedSlots.length + selectedSlots.indexOf(min.slot);
        const eIdx = DAYS.indexOf(e.day) * selectedSlots.length + selectedSlots.indexOf(e.slot);
        return eIdx < minIdx ? e : min;
      });
      answer = `${next.person} (${next.day} at ${next.slot})`;
      question = `Who has an appointment immediately after ${a.person}?`;
      trace.push({ text: `${a.person} is at ${a.day} ${a.slot}. Next is ${next.person} at ${next.day} ${next.slot}.` });
      break;
    }
    case "count_on_day": {
      const day = rng.pick(selectedDays);
      const count = schedule.filter(e => e.day === day).length;
      answer = String(count);
      question = `How many persons have appointments on ${day}?`;
      trace.push({ text: `On ${day}, ${count} persons have appointments: ${schedule.filter(e => e.day === day).map(e => e.person).join(", ")}.` });
      break;
    }
  }

  return {
    params: {
      persons: selectedPersons,
      days: selectedDays,
      slots: selectedSlots,
      constraints: constraints.map(toPlain),
      questionType,
      target: answer,
    },
    schedule,
    answer,
    question,
    trace,
  };
}

// ============================================================================
// Generator Export
// ============================================================================

export const schedulingTimelineGenerator: Generator = {
  id: "v.scheduling.timeline",
  topic: "Scheduling",
  subtopic: "Timeline (Days × Time Slots)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, schedule, answer, question, trace } = generateScheduling(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: `${rng.pick(params.days as string[])} at ${rng.pick(params.slots as string[])}`, misconception: "Random day/slot" },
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
      learningObjective: "Solve scheduling puzzles with days × time slots grid using exact, relative, and range constraints.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Draw a grid: days as rows, time slots as columns. Place exact constraints first. Then use relative clues (before/after, same day/slot).",
      alternativeMethod: "Table: Person | Day | Slot. Fill systematically from constraints.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Scheduling puzzle with ${(params.days as string[]).length} days and ${(params.slots as string[]).length} time slots. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { days: string[]; slots: string[]; constraints: unknown[]; questionType: string };
    let b = 0.0;
    b += (p.days.length - 4) * 0.15;
    b += (p.slots.length - 3) * 0.15;
    b += p.constraints.length * 0.1;
    if (["before_after", "count_on_day"].includes(p.questionType)) b += 0.2;
    return Math.max(-1, Math.min(2, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { days: string[]; slots: string[]; constraints: unknown[]; questionType: string };
      return `scheduling:timeline:days=${p.days.length}:slots=${p.slots.length}:constraints=${p.constraints.length}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// Register
registerGenerator(schedulingTimelineGenerator);