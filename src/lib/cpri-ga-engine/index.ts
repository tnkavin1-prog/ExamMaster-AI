// ============================================================================
// CPRI GA Rule-Based Quiz Engine — public API
// ----------------------------------------------------------------------------
// 100% offline, deterministic, zero external dependencies. Ingest raw prose (or
// a KnowledgePoint) and get CPRI/PSU exam-grade MCQs across 5 archetypes.
//
//   const { generateCpriGa } = require("@/lib/cpri-ga-engine");
//   const out = generateCpriGa("The National Green Hydrogen Mission aims to achieve 5 MMT by 2030…");
//   out.questions // [{ archetype, question, options, correctAnswer, explanation, … }]
// ============================================================================

import { Rng } from "@/reasoning/engine/rng";
import { tokenize } from "./tokenizer";
import { detectArchetype, type DetectorContext } from "./archetypes";
import { normalize } from "./normalize";
import { validate } from "./validate";
import { kpToProse } from "./kpToProse";
import type {
  CpriGaEngineOutput,
  CpriGaGenerateOptions,
  CpriGaQuestion,
  KpLike,
} from "./types";

export type { CpriGaQuestion, CpriGaEngineOutput, Archetype, CpriGaTopic, KpLike } from "./types";
export { kpToProse } from "./kpToProse";
export { mapToDbCpriQuestion, archetypeToQuestionType } from "./mapToDb";
export { CPRI_GA_DICTIONARIES } from "./dictionaries";

/**
 * Generate questions from raw prose or a KnowledgePoint.
 * Deterministic: same input + same seed => identical output.
 */
export function generateCpriGa(
  input: string | KpLike,
  opts: CpriGaGenerateOptions = {},
): CpriGaEngineOutput {
  const seed = opts.seed ?? 42;
  const maxPerInput = opts.maxPerInput ?? 5;

  // Resolve input -> prose (+ optional trap hint).
  let prose: string;
  let trapHint: string | undefined;
  if (typeof input === "string") {
    prose = input;
  } else {
    const r = kpToProse(input);
    prose = r.prose;
    trapHint = r.trapHint;
  }

  const sentences = tokenize(prose);
  const baseRng = new Rng(seed);
  const questions: CpriGaQuestion[] = [];
  const breakdown: Record<string, number> = {};

  for (let i = 0; i < sentences.length && questions.length < maxPerInput; i++) {
    const sentence = sentences[i];
    const context: DetectorContext = {
      sentence,
      siblings: sentences,
      rng: baseRng.fork(`sentence:${i}`),
      trapHint,
    };
    const detected = detectArchetype(context);
    if (!detected) continue;
    const normalized = normalize(detected, baseRng.fork(`normalize:${i}`));
    if (!normalized) continue;
    if (!validate(normalized)) continue;
    normalized.id = questions.length;
    questions.push(normalized);
    breakdown[normalized.archetype] = (breakdown[normalized.archetype] ?? 0) + 1;
  }

  return {
    totalGenerated: questions.length,
    archetypeBreakdown: breakdown,
    questions,
  };
}