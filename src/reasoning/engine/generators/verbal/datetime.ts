// ============================================================================
// Verbal date/time — clock-hand angles and day-of-week (calendar) reasoning.
// ----------------------------------------------------------------------------
// Both questions are computed EXACTLY from pure arithmetic. The clock angle uses
// the closed form |30·H − 5.5·M|; the day-of-week uses Zeller's congruence so we
// never touch `new Date()` (which would break determinism / SSR portability).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

// ---------------------------------------------------------------------------
// 1) Angle between the clock hands at H:MM
// ---------------------------------------------------------------------------
//
// The minute hand moves 6°/min; the hour hand moves 0.5°/min. At H:MM:
//   minuteAngle = 6·M           (measured clockwise from 12)
//   hourAngle   = 30·H + 0.5·M
//   between     = |hourAngle − minuteAngle| = |30·H − 5.5·M|
// Then take the smaller of {between, 360 − between}.
// ---------------------------------------------------------------------------

/** Round to nearest 0.5 to keep the displayed answer clean. */
function round05(x: number): number {
  return Math.round(x * 2) / 2;
}

/** Format a degree value without a trailing ".0" (e.g. 90, 97.5). */
function fmtDeg(x: number): string {
  return Number.isInteger(x) ? String(x) : x.toFixed(1);
}

function buildClockAngle(rng: GenContext["rng"]): {
  hour: number;
  minute: number;
  answer: number;
  rawBetween: number;
} {
  // Prefer minutes that are multiples of 5 (clean half-degree results).
  for (let attempt = 0; attempt < 64; attempt++) {
    const hour = rng.int(1, 12);
    const minute = rng.pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const);
    const rawBetween = round05(Math.abs(30 * hour - 5.5 * minute));
    const answer = round05(Math.min(rawBetween, 360 - rawBetween));
    // Need a strictly positive, non-degenerate angle for clean distractors.
    if (answer > 0 && answer < 180) {
      return { hour, minute, answer, rawBetween };
    }
  }
  // Deterministic fallback (3:00 → 90°).
  return { hour: 3, minute: 0, answer: 90, rawBetween: 90 };
}

export const clockAngleGenerator: Generator = {
  id: "v.clock.angle",
  topic: "Clocks",
  subtopic: "Angle Between Hands",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { hour, minute, answer, rawBetween } = buildClockAngle(rng);
    const mm = String(minute).padStart(2, "0");
    const timeStr = `${hour}:${mm}`;

    const minuteOnly = round05(5.5 * minute); // ignored the hour hand entirely
    const noHourMove = round05(Math.abs(30 * hour - 6 * minute)); // forgot hour-hand drift
    const reflex = round05(360 - answer); // reflex angle

    const distractors = numericDistractors(
      rng,
      answer,
      3,
      [
        { value: noHourMove, misconception: "Forgot the hour hand also moves (used 6·M instead of 5.5·M)" },
        { value: minuteOnly, misconception: "Used only the minute term 5.5·M and dropped the 30·H" },
        { value: reflex, misconception: "Gave the reflex angle instead of the smaller angle" },
        { value: round05(rawBetween), misconception: "Did not take the smaller of the two arcs" },
        { value: round05(answer + 30), misconception: "Miscounted the hour position by one hour" },
      ],
      { positiveOnly: true },
    );

    const { options, correctOptionId } = assembleOptions(rng, { text: fmtDeg(answer) }, distractors);

    const trace: Step[] = [
      { text: `The minute hand is at 6·M = 6·${minute} = ${fmtDeg(round05(6 * minute))}° from 12.` },
      { text: `The hour hand is at 30·H + 0.5·M = 30·${hour} + 0.5·${minute} = ${fmtDeg(round05(30 * hour + 0.5 * minute))}°.` },
      { text: `Their gap is |30·H − 5.5·M| = |30·${hour} − 5.5·${minute}| = ${fmtDeg(rawBetween)}°.` },
      { text: `The smaller angle is min(${fmtDeg(rawBetween)}, ${fmtDeg(round05(360 - rawBetween))}) = ${fmtDeg(answer)}°.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { hour, minute, answer },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ minute }),
      level: minute === 0 ? "EASY" : "MEDIUM",
      estimatedTimeSec: 50,
      learningObjective: "Compute the angle between clock hands using |30·H − 5.5·M|.",
      prompt: `What is the angle (the smaller one) between the hour and minute hands of a clock at ${timeStr}?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Use the formula angle = |30·H − 5.5·M| degrees, then take the smaller of that and 360 minus it. At ${timeStr}: |30·${hour} − 5.5·${minute}| = ${fmtDeg(rawBetween)}°, and the smaller angle is ${fmtDeg(answer)}°.`,
      shortcut: `Remember one number: |30H − 5.5M|. If it exceeds 180, subtract from 360 for the smaller angle.`,
      alternativeMethod: `Find each hand's position from 12 separately (minute = 6·M, hour = 30·H + 0.5·M) and subtract.`,
      structuralHash: structuralHash({ g: this.id, hour, minute, answer }),
      a11yDescription: `Clock angle question. Find the smaller angle between the hour and minute hands at ${timeStr}.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ hour, minute, answer } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const minute = Number((params as { minute?: number }).minute ?? 0);
    if (minute === 0) return -0.4; // on-the-hour: angle is just 30·H
    if (minute % 15 === 0) return 0.2;
    return 0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `datetime:clock-angle:hour=${params.hour}:minute=${params.minute}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 2) Day of the week via Zeller's congruence (pure arithmetic, no `new Date`)
// ---------------------------------------------------------------------------
//
// Gregorian Zeller's congruence:
//   h = (q + floor(13(m+1)/5) + K + floor(K/4) + floor(J/4) + 5J) mod 7
// where:
//   q = day of month
//   m = month, with March=3 … December=12, and Jan=13, Feb=14 of the PREVIOUS year
//   K = year of the century (year mod 100)   [adjusted year, after Jan/Feb shift]
//   J = zero-based century (floor(year/100))  [adjusted year]
// Result h: 0=Saturday, 1=Sunday, 2=Monday, 3=Tuesday, 4=Wednesday,
//           5=Thursday, 6=Friday.
//
// Sanity checks (verified by hand; DAY_NAMES order matches this variant):
//   15 August 1947  → h = 6 → Friday    ✓
//   26 January 1950 → h = 5 → Thursday  ✓ (Republic Day of India)
//   1 January 2000  → h = 0 → Saturday  ✓
// ---------------------------------------------------------------------------

// Index by Zeller's h: 0=Saturday … 6=Friday.
const DAY_NAMES = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Days in a month for a given (real) year, with Gregorian leap rule. */
function daysInMonth(year: number, month1to12: number): number {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const lengths = [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month1to12 - 1];
}

/** Zeller's congruence → index 0..6 into DAY_NAMES (0=Saturday). Pure arithmetic. */
function zeller(day: number, month1to12: number, year: number): number {
  let m = month1to12;
  let y = year;
  if (m < 3) {
    m += 12; // Jan→13, Feb→14
    y -= 1; // counted as months of the previous year
  }
  const K = y % 100;
  const J = Math.floor(y / 100);
  const h = (day + Math.floor((13 * (m + 1)) / 5) + K + Math.floor(K / 4) + Math.floor(J / 4) + 5 * J) % 7;
  return ((h % 7) + 7) % 7; // normalise (defensive; h is already non-negative)
}

export const dayOfWeekGenerator: Generator = {
  id: "v.calendar.day",
  topic: "Calendars",
  subtopic: "Day of the Week",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const year = rng.int(1950, 2050);
    const month = rng.int(1, 12);
    const day = rng.int(1, daysInMonth(year, month));

    const h = zeller(day, month, year);
    const answer = DAY_NAMES[h];
    const dateStr = `${day} ${MONTH_NAMES[month - 1]} ${year}`;
    const tense = year > 2026 ? "will" : "was";

    // Adjacent weekdays in the 7-day cycle make the most natural distractors.
    // DAY_NAMES is in Zeller order, not Sun..Sat, but ±1/±2 around `h` are still
    // genuinely adjacent days on the calendar wheel, just offset — to keep them
    // intuitive we map onto the conventional Sunday..Saturday wheel.
    const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
    const idx = WEEK.indexOf(answer as (typeof WEEK)[number]);
    const wheel = (off: number): string => WEEK[((idx + off) % 7 + 7) % 7];

    const distractors = stringDistractors(rng, answer, 3, [
      { value: wheel(1), misconception: "Off by one day forward in the week" },
      { value: wheel(-1), misconception: "Off by one day backward in the week" },
      { value: wheel(2), misconception: "Off by two days forward (miscounted leap/odd days)" },
      { value: wheel(-2), misconception: "Off by two days backward (miscounted leap/odd days)" },
      { value: wheel(3), misconception: "Counted an extra leap day" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const mAdj = month < 3 ? month + 12 : month;
    const yAdj = month < 3 ? year - 1 : year;
    const trace: Step[] = [
      { text: `Use Zeller's congruence. Treat January and February as months 13 and 14 of the previous year, so here m=${mAdj}, year=${yAdj}.` },
      { text: `Let K = year mod 100 = ${yAdj % 100} and J = floor(year/100) = ${Math.floor(yAdj / 100)}.` },
      { text: `h = (q + ⌊13(m+1)/5⌋ + K + ⌊K/4⌋ + ⌊J/4⌋ + 5J) mod 7 = ${h}.` },
      { text: `h=${h} maps to ${answer} (0=Saturday, 1=Sunday, … , 6=Friday).` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { day, month, year, dayName: answer, h },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ year }),
      level: "MEDIUM",
      estimatedTimeSec: 60,
      learningObjective: "Determine the day of the week for any date using Zeller's congruence.",
      prompt: `What day of the week ${tense} ${dateStr}?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Applying Zeller's congruence to ${dateStr} gives h=${h}, which is ${answer}. (Jan/Feb are treated as months 13/14 of the prior year; h is read as 0=Saturday … 6=Friday.)`,
      shortcut: `Memorise month codes and the year code; add day + month code + year code + century code, then mod 7 — far faster than the full formula under exam time.`,
      alternativeMethod: `Anchor to a known reference day (e.g. 1 Jan 2000 = Saturday) and count odd days forward/backward to the target date.`,
      structuralHash: structuralHash({ g: this.id, day, month, year }),
      a11yDescription: `Calendar question. Find the day of the week for ${dateStr}.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ day, month, year, dayName: answer, h } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const year = Number((params as { year?: number }).year ?? 2000);
    // Dates outside the current century require a century-code switch — slightly harder.
    return year < 2000 || year >= 2100 ? 0.7 : 0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `datetime:day-of-week:day=${params.day}:month=${params.month}:year=${params.year}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(clockAngleGenerator);
registerGenerator(dayOfWeekGenerator);
