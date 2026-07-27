import type { GenContext, QuestionInstance, ValidationResult, TopicValidator } from "../types";
import { seriesValidator } from "./topics/series";
import { verbalCoreValidator } from "./topics/verbal-core";
import { verbalMiscValidator } from "./topics/verbal-misc";
import { nonVerbalValidator } from "./topics/non-verbal";
import { phase5Validator } from "./topics/phase5";
import { sscAuthenticityValidator } from "./topics/ssc-authenticity";
import { distractorQualityValidator } from "./topics/distractor-quality";

const allTopicValidators: TopicValidator[] = [
  seriesValidator,
  verbalCoreValidator,
  verbalMiscValidator,
  nonVerbalValidator,
  phase5Validator,
  sscAuthenticityValidator,
  distractorQualityValidator,
];

const validatorByGenerator = new Map<string, TopicValidator[]>();
for (const v of allTopicValidators) {
  for (const gid of v.generatorIds) {
    if (gid === "*") continue;
    const list = validatorByGenerator.get(gid) ?? [];
    list.push(v);
    validatorByGenerator.set(gid, list);
  }
}

const globalValidators = allTopicValidators.filter((v) => v.generatorIds.includes("*"));

export function runTopicValidators(
  question: QuestionInstance,
  ctx?: GenContext,
): ValidationResult {
  const all: ValidationResult[] = [];

  for (const gv of globalValidators) {
    all.push(gv.validate(question, ctx));
  }

  const specific = validatorByGenerator.get(question.generatorId);
  if (specific) {
    for (const sv of specific) {
      all.push(sv.validate(question, ctx));
    }
  }

  return mergeResults(all);
}

function mergeResults(results: ValidationResult[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const r of results) {
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }
  return { valid: errors.length === 0, errors, warnings };
}
