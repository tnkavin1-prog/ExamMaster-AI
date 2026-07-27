// ============================================================================
// @reasoning/engine — public API.
// ----------------------------------------------------------------------------
// Pure, deterministic, isomorphic. Runs identically in the browser (render the
// question) and on the Node server (grade from the seed). No DOM, no Math.random,
// no Date.now anywhere below this surface.
// ============================================================================

// Core primitives
export { Rng, makeRng, hashStringToSeed } from "./rng";
export * as geometry from "./core/geometry";
export { Path } from "./core/path";
export {
  structuralHash,
  stableStringify,
  hashString,
  canonicalKeyOriented,
  normalizePoints,
} from "./core/canonical";

// Scene & rendering
export type {
  Scene,
  SceneNode,
  Style,
  GroupNode,
  PolygonNode,
  CircleNode,
  TextNode,
} from "./scene/types";
export { renderSvg, type RenderOptions } from "./scene/svg";
export { PALETTES, type PaletteName, type Palette } from "./scene/palette";

// Contract & types
export type {
  QuestionInstance,
  Generator,
  GenContext,
  Option,
  Step,
  Level,
  Lang,
  LocalizedText,
  ValidationIssue,
} from "./types";
export { localize, LEVELS } from "./types";

// Registry
export {
  registerGenerator,
  getGenerator,
  hasGenerator,
  allGenerators,
  generatorsByTopic,
  generatorsByExamTag,
} from "./registry";

// Generation / grading
export {
  generateQuestion,
  regenerate,
  grade,
  GenerationError,
  type GenerateOptions,
  type GradeResult,
} from "./generate";

// Validation
export { validateInstance, type ValidateConfig } from "./validate/invariants";

// NOTE: generators self-register on import. Import "./generators" (added in M1)
// to populate the registry before calling generateQuestion.
