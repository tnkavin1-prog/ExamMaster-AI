// ============================================================================
// CPRI GA Rule-Based Quiz Engine — the 5 archetype detectors + fallback
// Each detector is a pure function: (sentence, siblings, dict, rng, trapHint)
// -> CpriGaQuestion | null. They only emit questions they can support with a
// real fact AND real distractors — never fabricated content (Zero Hallucination).
// Options are emitted in fixed order with correctAnswer='A'; normalize shuffles.
// ============================================================================

import { Rng } from "@/reasoning/engine/rng";
import {
  CPRI_GA_DICTIONARIES as D,
  ministryCluster,
  stateCluster,
  resolveMinistry,
  resolveState,
  classifyTopic,
} from "./dictionaries";
import {
  pickMinistryDistractors,
  pickStateDistractors,
  swapUnit,
  flipPolarity,
  isAbsoluteDistortion,
  formatNumber,
} from "./distractors";
import type { Archetype, CpriGaQuestion, CpriGaTopic, OptionLetter } from "./types";

export interface DetectorContext {
  sentence: string;
  siblings: string[];
  rng: Rng;
  trapHint?: string;
}

const LETTERS: OptionLetter[] = ["A", "B", "C", "D"];

/** Build a fixed-order question (correct at A, distractors after). */
function makeQuestion(
  archetype: Archetype,
  topic: CpriGaTopic,
  question: string,
  correct: string,
  distractors: string[],
  sourceSentence: string,
  explanation: string,
): CpriGaQuestion {
  const options = { A: "", B: "", C: "", D: "" } as Record<OptionLetter, string>;
  options.A = correct;
  distractors.forEach((d, i) => {
    options[LETTERS[i + 1]] = d;
  });
  return {
    id: 0,
    archetype,
    topic,
    difficulty: "CPRI_Standard",
    question,
    options,
    correctAnswer: "A",
    sourceSentence,
    explanation,
  };
}

function trimLead(s: string, max = 80): string {
  const t = s.trim().replace(/[.,;:]+$/, "");
  return t.length > max ? t.slice(0, max).trim() + "…" : t;
}

/**
 * Extract a clean subject phrase for INCORRECT-stem questions. Prefers the
 * phrase before the first main verb (e.g. "The metering standard is…" -> "The
 * metering standard"), else the phrase before the first delimiter (comma /
 * dash / colon), else a capped lead of the sentence. If the result still reads
 * like a full clause (contains a verb), falls back to a minimal subject.
 */
const SUBJECT_VERB_RE = /\b(?:is|are|was|were|has|have|had|mandates|requires|stipulates|provides|states|honours|honors|awards|seeks|aims|targets)\b/i;
function extractSubject(sentence: string): string {
  const s = sentence.trim();
  const verbCut = s.split(/\s+(?:is|are|was|were|has|have|had|mandates|requires|stipulates|provides|states)\s+/i)[0].trim();
  const candidates: string[] = [];
  if (verbCut.length >= 3 && verbCut.length <= 60) candidates.push(verbCut);
  const delimiterCut = s.split(/[,\u2014\u2013:]/)[0].trim();
  if (delimiterCut.length >= 3 && delimiterCut.length <= 60) candidates.push(delimiterCut);
  for (const c of candidates) {
    if (!SUBJECT_VERB_RE.test(c)) return c;
  }
  // "The award honours exceptional service…" -> "The award"
  const words = s.split(/\s+/);
  const firstNoun = words.slice(0, 3).join(" ");
  if (!SUBJECT_VERB_RE.test(firstNoun)) return firstNoun;
  const firstNoun2 = words.slice(0, 2).join(" ");
  if (!SUBJECT_VERB_RE.test(firstNoun2)) return firstNoun2;
  return trimLead(s, 40);
}

// ---------------------------------------------------------------------------
// Archetype 1 — Nodal Ministry & Statutory Governance Traps
// ---------------------------------------------------------------------------
const A1_RE =
  /(.+?)\s+(?:functions under|is under the aegis of|is an?\s+(?:statutory|autonomous|constitutional)\s+body\s+under|was established by|operates under the administrative control of)\s+(?:the\s+)?(Ministry of [A-Za-z]+(?:\s+[A-Za-z]+)*|NITI Aayog|Department of [A-Za-z]+(?:\s+[A-Za-z]+)*)/i;

function detectMinistryGovernance(ctx: DetectorContext): CpriGaQuestion | null {
  const m = ctx.sentence.match(A1_RE);
  if (!m) return null;
  const entity = trimLead(m[1]);
  const ministry = resolveMinistry(m[2]);
  if (!ministry) return null;
  const cluster = ministryCluster(ministry);
  if (!cluster) return null;
  const distractors = pickMinistryDistractors(ministry, cluster, ctx.rng);
  const question = `With reference to institutional governance in India, which of the following Ministries/Bodies exercises administrative control over ${entity}?`;
  const explanation = `${entity} is governed by the ${ministry}. The remaining options are Ministries/Bodies in the same governance cluster and are not its administrative head.`;
  return makeQuestion(
    "MINISTRY_GOVERNANCE",
    "Power Sector & Grid Governance",
    question,
    ministry,
    distractors,
    ctx.sentence,
    explanation,
  );
}

// ---------------------------------------------------------------------------
// Archetype 2 — Target Year, Metric & Numerical Parameter Traps
// ---------------------------------------------------------------------------
// Units sorted longest-first so "lakh crore" is matched before "crore".
const UNIT_ALT = [...D.metricUnits].sort((a, b) => b.length - a.length).join("|");
const A2_RE = new RegExp(
  `(.+?)\\s+(?:aims to|targets|mandates|achieve|installed capacity of|budget of|outlay of)\\s+(?:an?\\s+|Rs\\.?\\s*|USD\\s*)?(\\d+(?:\\.\\d+)?)\\s*(${UNIT_ALT})`,
  "i",
);
// Separate, lenient year capture (the A2_RE tail above is all-optional and would
// otherwise never bind the year — e.g. "500 GW of renewable capacity by 2030").
const YEAR_RE = /(?:by|in|before)\s*(20\d\d)/i;

function detectMetricTarget(ctx: DetectorContext): CpriGaQuestion | null {
  const m = ctx.sentence.match(A2_RE);
  if (!m) return null;
  const subject = trimLead(m[1]);
  const value = parseFloat(m[2]);
  const unit = m[3];
  const year = ctx.sentence.match(YEAR_RE)?.[1] ? parseInt(ctx.sentence.match(YEAR_RE)![1], 10) : null;

  const correct = `${formatNumber(value)} ${unit}` + (year ? ` by ${year}` : "");

  const distractors: string[] = [];
  // D1: value scaled 0.5 or 1.5
  const scaled = ctx.rng.bool() ? value * 0.5 : value * 1.5;
  distractors.push(`${formatNumber(scaled)} ${unit}` + (year ? ` by ${year}` : ""));
  // D2: same value, shifted year (+5 / -2) — only if a year is present
  if (year !== null) {
    const shift = ctx.rng.bool() ? 5 : -2;
    distractors.push(`${formatNumber(value)} ${unit} by ${year + shift}`);
  } else {
    distractors.push(`${formatNumber(value * 2)} ${unit}`);
  }
  // D3: unit swap (or value*3 as fallback)
  const swapped = swapUnit(unit);
  distractors.push(
    swapped
      ? `${formatNumber(value)} ${swapped}` + (year ? ` by ${year}` : "")
      : `${formatNumber(value * 3)} ${unit}` + (year ? ` by ${year}` : ""),
  );

  const question = `According to the stated mandate, ${subject} is expected to achieve which of the following ${unit} targets?`;
  const explanation = `${subject} is mandated to achieve ${correct}. The distractors mislead by scaling the value, shifting the timeline, or swapping the unit.`;
  const topic = classifyTopic(ctx.sentence, "Energy Schemes & Policies");
  return makeQuestion("METRIC_TARGET", topic, question, correct, distractors, ctx.sentence, explanation);
}

// ---------------------------------------------------------------------------
// Archetype 3 — Multi-Statement Policy & Scheme Evaluation
// ---------------------------------------------------------------------------
const SCHEME_NAME_RE = new RegExp(
  `(${D.schemeKeywords.sort((a, b) => b.length - a.length).join("|")})`,
  "i",
);

function detectMultiStatementScheme(ctx: DetectorContext): CpriGaQuestion | null {
  const name = ctx.sentence.match(SCHEME_NAME_RE)?.[1];
  if (!name) return null;
  // Statement 1 = the source sentence (assumed correct). Statement 2 must be a
  // guaranteed distortion: prefer a polarity flip of the source sentence; fall
  // back to a trapHint only if it reads like an unambiguous absolute
  // distortion (soft traps in the corpus are often true statements).
  const st2 = flipPolarity(ctx.sentence) ?? (ctx.trapHint && isAbsoluteDistortion(ctx.trapHint) ? ctx.trapHint : null);
  if (!st2) return null;
  const s1 = ctx.sentence.trim();
  const s2 = st2.trim();
  if (s2.toLowerCase() === s1.toLowerCase()) return null;

  const question = `With reference to the ${name}, consider the following statements:\n1. ${s1}\n2. ${s2}\n\nWhich of the statements given above is/are correct?`;
  const options = {
    A: "1 only",
    B: "2 only",
    C: "Both 1 and 2",
    D: "Neither 1 nor 2",
  };
  const explanation = `Statement 1 is correct as per the official framework of the ${name}. Statement 2 is incorrect because it distorts the funding/eligibility/provision. Hence "1 only".`;
  return {
    id: 0,
    archetype: "MULTI_STATEMENT_SCHEME",
    topic: "Energy Schemes & Policies",
    difficulty: "CPRI_Standard",
    question,
    options,
    correctAnswer: "A",
    sourceSentence: ctx.sentence,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Archetype 4 — Geographic, Power Installation & Asset Location Mapping
// ---------------------------------------------------------------------------
const ASSET_ALT = D.geographyAssets.sort((a, b) => b.length - a.length).join("|");
const A4_RE = new RegExp(
  `(.+?(?:${ASSET_ALT}))\\s+(?:is located in|situated at|developed in|commissioned in|established at)\\s+([A-Za-z]+(?:\\s+[A-Za-z]+)*)`,
  "i",
);

function detectGeographicAsset(ctx: DetectorContext): CpriGaQuestion | null {
  const m = ctx.sentence.match(A4_RE);
  if (!m) return null;
  const asset = trimLead(m[1]);
  const state = resolveState(m[2]);
  if (!state) return null;
  const cluster = stateCluster(state);
  if (!cluster) return null;
  const distractors = pickStateDistractors(state, cluster, ctx.rng);
  const question = `${asset} is located in which of the following States/Union Territories?`;
  const explanation = `${asset} is situated in ${state}. The remaining options are States in the same/adjacent cluster, testing precise location recall.`;
  return makeQuestion(
    "GEOGRAPHIC_ASSET",
    "Indian Geography & Energy Assets",
    question,
    state,
    distractors,
    ctx.sentence,
    explanation,
  );
}

// ---------------------------------------------------------------------------
// Archetype 5 — Negative Constraint & Standards Traps
// ---------------------------------------------------------------------------
const A5_TRIGGER =
  /except|unless|does not apply to|exempts|mandatory for|maximum permissible|prohibits|excluding/i;

function detectNegativeConstraint(ctx: DetectorContext): CpriGaQuestion | null {
  if (!A5_TRIGGER.test(ctx.sentence)) return null;
  const falsified =
    flipPolarity(ctx.sentence) ?? (ctx.trapHint && isAbsoluteDistortion(ctx.trapHint) ? ctx.trapHint : null);
  if (!falsified) return null;
  // Pull up to 3 distinct true statements from sibling sentences (the passage).
  const trueStmts = ctx.siblings
    .filter((s) => s !== ctx.sentence)
    .map((s) => s.trim())
    .filter((s) => s.toLowerCase() !== falsified.trim().toLowerCase())
    .filter((s) => s.length >= 20);
  const picks = ctx.rng.sample([...new Set(trueStmts)], Math.min(3, new Set(trueStmts).size));
  if (picks.length < 3) return null; // not enough passage evidence

  const subject = extractSubject(ctx.sentence);
  const options = { A: "", B: "", C: "", D: "" } as Record<OptionLetter, string>;
  options.A = falsified; // the INCORRECT statement (correct answer for an INCORRECT-stem question)
  picks.forEach((p, i) => {
    options[LETTERS[i + 1]] = p;
  });
  const question = `Which of the following statements regarding ${subject} is INCORRECT?`;
  const explanation = `${falsified} is INCORRECT because it reverses the actual provision/standard. The remaining statements are accurate as per the passage.`;
  return {
    id: 0,
    archetype: "NEGATIVE_CONSTRAINT",
    topic: classifyTopic(ctx.sentence, "Power Sector & Grid Governance"),
    difficulty: "CPRI_Standard",
    question,
    options,
    correctAnswer: "A",
    sourceSentence: ctx.sentence,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Dispatcher — try archetypes 1→2→3→4→5 in order; else null (drop the sentence).
// The "universal conceptual fallback" is deliberately a null: we never fabricate
// a question or a distractor the source text cannot support (Zero Hallucination).
// ---------------------------------------------------------------------------
export function detectArchetype(ctx: DetectorContext): CpriGaQuestion | null {
  return (
    detectMinistryGovernance(ctx) ||
    detectMetricTarget(ctx) ||
    detectMultiStatementScheme(ctx) ||
    detectGeographicAsset(ctx) ||
    detectNegativeConstraint(ctx) ||
    null
  );
}