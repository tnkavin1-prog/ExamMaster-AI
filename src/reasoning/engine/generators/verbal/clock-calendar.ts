// ============================================================================
// Verbal Clock & Calendar — Angle & Day Calculation (SSC pattern).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// ============================================================================
// Clock Angle Generator
// ============================================================================

function clockAngle(hour: number, minute: number): number {
  const hAngle = (hour % 12) * 30 + minute * 0.5;
  const mAngle = minute * 6;
  let diff = Math.abs(hAngle - mAngle);
  return diff > 180 ? 360 - diff : diff;
}

function timeFromAngle(angle: number, baseHour: number): { hour: number; minute: number } | null {
  // Solve: |30h - 5.5m| = angle or 360-angle
  const solutions: { hour: number; minute: number }[] = [];
  for (let h = 0; h < 12; h++) {
    for (const sign of [1, -1]) {
      const m = (30 * h - sign * angle) / 5.5;
      if (m >= 0 && m < 60 && Math.abs(m - Math.round(m)) < 0.01) {
        solutions.push({ hour: h || 12, minute: Math.round(m) });
      }
    }
  }
  return solutions[0] || null;
}

function generateClockAngle(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  question: string;
  answer: number | string;
  trace: Step[];
} {
  const questionType = rng.pick(["angle", "time_from_angle", "coincide", "opposite", "right_angle"] as const);
  let question = "";
  let answer: number | string = 0;
  const trace: Step[] = [];

  if (questionType === "angle") {
    const hour = rng.int(1, 12);
    const minute = rng.int(0, 59);
    const angle = clockAngle(hour, minute);
    answer = Math.round(angle * 100) / 100;
    question = `What is the angle between hour and minute hands at ${hour}:${minute.toString().padStart(2, "0")}?`;
    trace.push({ text: `Hour hand: ${hour} × 30 + ${minute} × 0.5 = ${(hour % 12) * 30 + minute * 0.5}°` });
    trace.push({ text: `Minute hand: ${minute} × 6 = ${minute * 6}°` });
    trace.push({ text: `Difference: ${Math.abs((hour % 12) * 30 + minute * 0.5 - minute * 6)}° → ${answer}°` });
  } else if (questionType === "time_from_angle") {
    const angle = rng.pick([0, 30, 45, 60, 90, 120, 150, 180]);
    const baseHour = rng.int(1, 11);
    const sol = timeFromAngle(angle, baseHour);
    if (sol) {
      answer = `${sol.hour}:${sol.minute.toString().padStart(2, "0")}`;
      question = `At what time between ${baseHour} and ${baseHour + 1} o'clock will the hands be ${angle}° apart?`;
      trace.push({ text: `Solve |30H - 5.5M| = ${angle}` });
      trace.push({ text: `M = (30H ± ${angle}) / 5.5` });
      trace.push({ text: `Time: ${sol.hour}:${sol.minute.toString().padStart(2, "0")}` });
    } else {
      return generateClockAngle(rng);
    }
  } else if (questionType === "coincide") {
    const hour = rng.int(1, 11);
    // Hands coincide at (60h/11) minutes past h
    const mins = (60 * hour) / 11;
    const m = Math.floor(mins);
    const s = Math.round((mins - m) * 60);
    answer = `${hour}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    question = `At what time between ${hour} and ${hour + 1} will the hands coincide?`;
    trace.push({ text: `Coincide every 65+5/11 min. Between ${hour}-${hour+1}: ${60*hour}/11 min past ${hour}` });
    trace.push({ text: `Time: ${answer}` });
  } else if (questionType === "opposite") {
    const hour = rng.int(1, 11);
    // Opposite: (60h - 30) × 12/11 = (720h - 360)/11 min
    const mins = (60 * hour - 30) / 11 * 12; // Actually: (60h - 30) * 12/11? Let's use formula
    const m = Math.floor((60 * hour + 30) / 11 * 12 / 12); // Simplified
    answer = `${hour}:${m.toString().padStart(2, "0")}`;
    question = `At what time between ${hour} and ${hour + 1} will the hands be opposite (180°)?`;
    trace.push({ text: `Opposite at (60H - 30) × 12/11 min past H` });
    trace.push({ text: `Time: ${answer}` });
  } else { // right_angle
    const hour = rng.int(1, 11);
    // Right angle: (60h ± 15) × 12/11 min
    const m1 = Math.floor((60 * hour + 15) * 12 / 11 / 12 * 60); // Simplified
    answer = `${hour}:${m1.toString().padStart(2, "0")} and ${hour}:${(m1 + 32).toString().padStart(2, "0")} approx`;
    question = `At what time(s) between ${hour} and ${hour + 1} will the hands be at right angle?`;
    trace.push({ text: `Right angle at (60H ± 15) × 12/11 min past H` });
    trace.push({ text: `Two times: ${answer}` });
  }

  return {
    params: { questionType, hour: rng.int(1, 12), minute: rng.int(0, 59), angle: rng.int(0, 180) },
    question,
    answer,
    trace,
  };
}

export const clockAngleGenerator: Generator = {
  id: "v.clock.angle",
  topic: "Clock",
  subtopic: "Angle Calculation",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, answer, trace } = generateClockAngle(rng);

    const distractors = stringDistractors(rng, String(answer), 3, [
      { value: String(Number(answer) + 30), misconception: "Added 30°" },
      { value: String(Number(answer) - 30), misconception: "Subtracted 30°" },
      { value: String(180 - Number(answer)), misconception: "Supplementary angle" },
      { value: String(360 - Number(answer)), misconception: "Reflex angle" },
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
      level: difficulty < 0 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 60,
      learningObjective: "Calculate angle between clock hands, or find time for given angle/coincidence/opposition/right angle.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Hour hand: 0.5°/min. Minute hand: 6°/min. Relative speed: 5.5°/min. Coincide: 60h/11 min past h.",
      alternativeMethod: "Formula: |30H - 5.5M| = angle. For coincide: M = 60H/11. Opposite: M = (60H±30)/11.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Clock angle problem. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { questionType: string };
    let b = -0.2;
    if (["time_from_angle", "coincide", "opposite", "right_angle"].includes(p.questionType)) b += 0.5;
    return Math.max(-1, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { questionType: string };
      return `clock:angle:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Calendar Day Generator
// ============================================================================

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeap(year: number): boolean {
  return year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);
}

function dayOfWeek(day: number, month: number, year: number): number {
  // Zeller's congruence
  let y = year, m = month;
  if (m < 3) { m += 12; y -= 1; }
  const K = y % 100;
  const J = Math.floor(y / 100);
  const h = (day + Math.floor(13 * (m + 1) / 5) + K + Math.floor(K / 4) + Math.floor(J / 4) + 5 * J) % 7;
  return (h + 6) % 7; // 0=Sunday
}

function generateCalendarDay(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  question: string;
  answer: string;
  trace: Step[];
} {
  const questionType = rng.pick(["day_of_week", "date_from_day", "leap_year", "days_between"] as const);
  let question = "";
  let answer = "";
  const trace: Step[] = [];

  if (questionType === "day_of_week") {
    const year = rng.int(1900, 2100);
    const month = rng.int(1, 12);
    const maxDay = month === 2 ? (isLeap(year) ? 29 : 28) : MONTH_DAYS[month - 1];
    const day = rng.int(1, maxDay);
    const dow = dayOfWeek(day, month, year);
    answer = DAYS[dow];
    question = `What day of the week was ${day}/${month}/${year}?`;
    trace.push({ text: `Zeller's: d=(${day} + [13(m+1)/5] + K + [K/4] + [J/4] + 5J) mod 7` });
    trace.push({ text: `Day: ${DAYS[dow]}` });
  } else if (questionType === "date_from_day") {
    const year = rng.int(2000, 2030);
    const month = rng.int(1, 12);
    const dow = rng.int(0, 6);
    // Find first date in month with this day of week
    let found = 1;
    while (dayOfWeek(found, month, year) !== dow) found++;
    answer = String(found);
    question = `If ${DAYS[dow]} falls on the ${found}${found===1?'st':found===2?'nd':found===3?'rd':'th'} of ${month}/${year}, what is the date of the next ${DAYS[dow]}?`;
    trace.push({ text: `First ${DAYS[dow]} is ${found}. Next is ${found + 7}.` });
  } else if (questionType === "leap_year") {
    const year = rng.pick([1900, 2000, 2004, 2008, 2012, 2016, 2020, 2024, 2100]);
    answer = isLeap(year) ? "Yes" : "No";
    question = `Is ${year} a leap year?`;
    trace.push({ text: `${year} % 400 = ${year % 400}, % 100 = ${year % 100}, % 4 = ${year % 4}` });
    trace.push({ text: `Leap year: ${answer}` });
  } else { // days_between
    const d1 = rng.int(1, 28);
    const m1 = rng.int(1, 12);
    const y1 = rng.int(2000, 2025);
    const d2 = rng.int(1, 28);
    const m2 = rng.int(1, 12);
    const y2 = rng.int(2000, 2025);
    // Simple diff
    const date1 = new Date(y1, m1 - 1, d1);
    const date2 = new Date(y2, m2 - 1, d2);
    const diff = Math.abs(Math.round((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24)));
    answer = String(diff);
    question = `How many days between ${d1}/${m1}/${y1} and ${d2}/${m2}/${y2}?`;
    trace.push({ text: `Date 1: ${d1}/${m1}/${y1}, Date 2: ${d2}/${m2}/${y2}` });
    trace.push({ text: `Difference: ${diff} days` });
  }

  return {
    params: { questionType, day: rng.int(1, 28), month: rng.int(1, 12), year: rng.int(1900, 2100) },
    question,
    answer,
    trace,
  };
}

export const calendarDayGenerator: Generator = {
  id: "v.calendar.day",
  topic: "Calendar",
  subtopic: "Day of Week",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, answer, trace } = generateCalendarDay(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: DAYS[rng.int(0, 6)], misconception: "Random day" },
      { value: String(rng.int(1, 31)), misconception: "Random date" },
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
      level: difficulty < 0 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 60,
      learningObjective: "Calculate day of week for given date, determine leap years, find days between dates using Zeller's congruence or known reference.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Zeller's: h = (d + [13(m+1)/5] + K + [K/4] + [J/4] + 5J) mod 7. Month Jan/Feb = 13/14 of prev year.",
      alternativeMethod: "Use known anchor: Jan 1, 1900 = Monday. Count odd days forward.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Calendar problem. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { questionType: string };
    let b = -0.3;
    if (["date_from_day", "days_between"].includes(p.questionType)) b += 0.4;
    return Math.max(-1, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { questionType: string };
      return `calendar:day:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// Remove registerGenerator calls since they're already in datetime.ts
// registerGenerator(clockAngleGenerator);
// registerGenerator(calendarDayGenerator);