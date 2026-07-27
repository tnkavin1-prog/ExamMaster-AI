// ============================================================================
// Universal validation invariants — enforced on EVERY generated instance.
// ----------------------------------------------------------------------------
// Nothing reaches a user until these pass. This is the teeth behind the brief's
// "every image must be mathematically correct" — correctness is ENFORCED here,
// not merely hoped for (fixes PDF weakness A5/A6).
// ============================================================================

import { renderSvg } from "../scene/svg";
import { hashString } from "../core/canonical";
import { checkInBounds } from "./bounds";
import { localize, type QuestionInstance, type ValidationIssue } from "../types";

export interface ValidateConfig {
  /** Expected option count (most exams use 4; some use 5). */
  expectedOptions?: number;
  /** Minimum distinct "signature" required between any two options. */
  requireDistinctOptions?: boolean;
}

/**
 * Compute a comparable signature for an option: verbal options use normalized
 * text; non-verbal options use the rendered SVG (palette-independent geometry is
 * captured because tokens render identically). This catches two options that
 * look the same OR a distractor that equals the correct answer.
 */
function optionSignature(opt: QuestionInstance["options"][number]): string {
  if (opt.scene) {
    // Geometry-only signature: render with a fixed palette, ignore colors.
    return "S:" + hashString(renderSvg(opt.scene, { palette: "light", decimals: 3 }));
  }
  if (opt.text != null) {
    return "T:" + localize(opt.text, "en").trim().toLowerCase().replace(/\s+/g, " ");
  }
  return "E:" + opt.id; // empty option — will be flagged separately
}

/** Run the universal invariants. Returns [] when the instance is valid. */
export function validateInstance(
  inst: QuestionInstance,
  cfg: ValidateConfig = {},
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const expected = cfg.expectedOptions ?? 4;

  // 1. Option count.
  if (inst.options.length !== expected) {
    issues.push({
      code: "OPTION_COUNT",
      message: `Expected ${expected} options, got ${inst.options.length}`,
    });
  }

  // 2. Exactly one correct option, and it exists.
  const correctMatches = inst.options.filter((o) => o.id === inst.correctOptionId);
  if (correctMatches.length === 0) {
    issues.push({ code: "NO_CORRECT", message: `correctOptionId "${inst.correctOptionId}" not among options` });
  } else if (correctMatches.length > 1) {
    issues.push({ code: "MULTI_CORRECT", message: `Duplicate option id "${inst.correctOptionId}"` });
  }

  // 3. Unique option ids.
  const ids = new Set<string>();
  for (const o of inst.options) {
    if (ids.has(o.id)) issues.push({ code: "DUP_ID", message: `Duplicate option id "${o.id}"` });
    ids.add(o.id);
  }

  // 4. Each option has content.
  for (const o of inst.options) {
    if (o.text == null && o.scene == null) {
      issues.push({ code: "EMPTY_OPTION", message: `Option "${o.id}" has neither text nor scene` });
    }
  }

  // 5. Distinct options (no two equal; in particular no distractor == correct).
  if (cfg.requireDistinctOptions !== false) {
    const sigs = inst.options.map(optionSignature);
    for (let i = 0; i < sigs.length; i++) {
      for (let j = i + 1; j < sigs.length; j++) {
        if (sigs[i] === sigs[j]) {
          issues.push({
            code: "DUP_OPTION",
            message: `Options "${inst.options[i].id}" and "${inst.options[j].id}" are identical`,
          });
        }
      }
    }
  }

  // 6. Required teaching/metadata present (the brief mandates these).
  if (!inst.solutionTrace || inst.solutionTrace.length === 0) {
    issues.push({ code: "NO_TRACE", message: "solutionTrace is empty" });
  }
  if (!localize(inst.explanation, "en").trim()) {
    issues.push({ code: "NO_EXPLANATION", message: "explanation is empty" });
  }
  if (!localize(inst.a11yDescription, "en").trim()) {
    issues.push({ code: "NO_A11Y", message: "a11yDescription is empty" });
  }
  if (!inst.structuralHash) {
    issues.push({ code: "NO_HASH", message: "structuralHash missing" });
  }

  // 7. Difficulty in calibrated range.
  if (inst.difficulty < -3 || inst.difficulty > 3) {
    issues.push({
      code: "DIFFICULTY_OUT_OF_RANGE",
      message: `Difficulty ${inst.difficulty} outside calibrated range [-3, 3]`,
    });
  }

  // 8. Logic signature present and non-empty (warn only — being added project-wide).
  if (!inst.logicSignature || inst.logicSignature.length === 0) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[Validation] ${inst.generatorId} missing logicSignature (seed ${inst.seed})`);
    }
  }

  // 9. Explanation quality — must be substantive reasoning.
  const exp = localize(inst.explanation, "en");
  if (exp.length < 40) {
    issues.push({ code: "EXPLANATION_TOO_SHORT", message: `Explanation only ${exp.length} chars, need ≥40` });
  } else if (/^(the answer is|answer:|correct option)/i.test(exp.trim())) {
    issues.push({ code: "EXPLANATION_NO_REASONING", message: "Explanation states answer without reasoning" });
  }

  // 10. A11y description quality.
  const a11y = localize(inst.a11yDescription, "en");
  if (a11y.length < 30) {
    issues.push({ code: "A11Y_TOO_SHORT", message: `a11yDescription only ${a11y.length} chars, need ≥30` });
  }

  // 11. Shortcut quality — if present, must be substantive.
  if (inst.shortcut) {
    const sc = localize(inst.shortcut, "en");
    if (sc.length < 20) {
      issues.push({ code: "SHORTCUT_TOO_SHORT", message: `shortcut only ${sc.length} chars, need ≥20` });
    }
  }

  // 12. Scenes stay inside their viewBox (catches clipped figures). Tolerant margin.
  for (const o of inst.options) {
    if (o.scene) checkInBounds(o.scene, `option ${o.id}`, issues);
  }
  if (inst.stem) checkInBounds(inst.stem, "stem", issues);

  return issues;
}
