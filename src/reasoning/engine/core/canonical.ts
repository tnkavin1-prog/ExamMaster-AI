// ============================================================================
// Canonicalization & structural hashing.
// ----------------------------------------------------------------------------
// Two purposes:
//   1. Compare figures for EQUALITY regardless of position/scale (and optionally
//      rotation/reflection) — used to guarantee answer options are distinct and
//      that no distractor accidentally equals the correct answer.
//   2. Produce a stable `structuralHash` for duplicate detection on the LOGICAL
//      spec (never on rendered pixels).
// ============================================================================

import { bbox, centroid, round, type Point } from "./geometry";

/**
 * Normalize a point set into a canonical frame: translate centroid to origin,
 * scale so the bounding box's larger side is 1. This makes "same shape, moved
 * or resized" compare equal. Rotation/reflection are intentionally NOT removed
 * here (orientation usually matters in mirror/rotation puzzles); use
 * `canonicalKeyOriented` when orientation matters, or pass through a transform
 * first if you want rotation-invariance.
 */
export function normalizePoints(pts: Point[]): Point[] {
  if (pts.length === 0) return [];
  const c = centroid(pts);
  const shifted = pts.map((p) => ({ x: p.x - c.x, y: p.y - c.y }));
  const box = bbox(shifted);
  const scale = Math.max(box.w, box.h) || 1;
  return shifted.map((p) => ({ x: p.x / scale, y: p.y / scale }));
}

/**
 * A canonical string key for a point set, orientation-sensitive. Rounded to keep
 * floating noise from breaking equality. Equal keys ⇒ same shape (up to
 * translation+uniform scale).
 */
export function canonicalKeyOriented(pts: Point[], decimals = 3): string {
  return normalizePoints(pts)
    .map((p) => `${round(p.x, decimals)},${round(p.y, decimals)}`)
    .join(";");
}

/** djb2 string hash → hex. Stable across runs and machines. */
export function hashString(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(h, 33) ^ str.charCodeAt(i)) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/**
 * Stable structural hash of any JSON-serializable spec. Keys are sorted so the
 * hash is independent of property insertion order.
 */
export function structuralHash(spec: unknown): string {
  return hashString(stableStringify(spec));
}

/** JSON.stringify with deterministically sorted object keys. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}
