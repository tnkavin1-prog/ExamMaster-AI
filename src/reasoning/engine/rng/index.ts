// ============================================================================
// Seeded PRNG — the ONLY source of randomness allowed in the reasoning engine.
// ----------------------------------------------------------------------------
// Why: every figure/question is a pure function of (generatorId, seed, params).
// Determinism is what makes "no stored images" possible — the same seed always
// reproduces the same question on any device, and the server can re-derive the
// correct answer from the seed alone (it never trusts the client).
//
// HARD RULE: never call Math.random() / Date.now() inside the engine. Use Rng.
// (xoshiro128** core: fast, high-quality, 2^128 period, fully deterministic.)
// ============================================================================

/** Hash an arbitrary string to a 32-bit unsigned int (FNV-1a). */
export function hashStringToSeed(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** SplitMix32 — used to expand a single 32-bit seed into the 4 state words. */
function splitmix32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x9e3779b9) | 0;
    let t = a ^ (a >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t = t ^ (t >>> 15);
    t = Math.imul(t, 0x735a2d97);
    return (t ^ (t >>> 15)) >>> 0;
  };
}

const rotl = (x: number, k: number): number => ((x << k) | (x >>> (32 - k))) >>> 0;

/**
 * Deterministic random-number generator. Construct from a numeric seed (or a
 * string, which is hashed). Two Rng instances with the same seed produce the
 * exact same stream forever.
 */
export class Rng {
  private s0: number;
  private s1: number;
  private s2: number;
  private s3: number;
  readonly seed: number;

  constructor(seed: number | string) {
    const numericSeed = typeof seed === "string" ? hashStringToSeed(seed) : seed >>> 0;
    this.seed = numericSeed;
    const sm = splitmix32(numericSeed === 0 ? 0x9e3779b9 : numericSeed);
    this.s0 = sm();
    this.s1 = sm();
    this.s2 = sm();
    this.s3 = sm();
  }

  /** Core: next raw 32-bit unsigned integer (xoshiro128**). */
  private nextUint32(): number {
    const result = (Math.imul(rotl(Math.imul(this.s1, 5) >>> 0, 7), 9) >>> 0) >>> 0;
    const t = (this.s1 << 9) >>> 0;
    this.s2 ^= this.s0;
    this.s3 ^= this.s1;
    this.s1 ^= this.s2;
    this.s0 ^= this.s3;
    this.s2 ^= t;
    this.s3 = rotl(this.s3, 11);
    return result >>> 0;
  }

  /** Float in [0, 1). */
  next(): number {
    // 53-bit-ish precision is unnecessary here; 32-bit mantissa is plenty.
    return this.nextUint32() / 0x100000000;
  }

  /** Float in [min, max). */
  float(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    if (max < min) [min, max] = [max, min];
    const range = max - min + 1;
    return min + Math.floor(this.next() * range);
  }

  /** True with probability p (default 0.5). */
  bool(p = 0.5): boolean {
    return this.next() < p;
  }

  /** Pick one element of a non-empty array. */
  pick<T>(arr: readonly T[]): T {
    if (arr.length === 0) throw new Error("Rng.pick: empty array");
    return arr[this.int(0, arr.length - 1)];
  }

  /** Pick `k` distinct elements (order randomized). Throws if k > arr.length. */
  sample<T>(arr: readonly T[], k: number): T[] {
    if (k > arr.length) throw new Error(`Rng.sample: k=${k} > length=${arr.length}`);
    return this.shuffle(arr).slice(0, k);
  }

  /** Fisher–Yates shuffle returning a NEW array (input untouched). */
  shuffle<T>(arr: readonly T[]): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Weighted pick. `weights[i]` is the relative weight of `items[i]`. */
  weighted<T>(items: readonly T[], weights: readonly number[]): T {
    if (items.length === 0 || items.length !== weights.length) {
      throw new Error("Rng.weighted: items/weights length mismatch");
    }
    let total = 0;
    for (const w of weights) {
      if (w < 0) throw new Error("Rng.weighted: negative weight");
      total += w;
    }
    if (total <= 0) throw new Error("Rng.weighted: total weight must be > 0");
    let r = this.next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r < 0) return items[i];
    }
    return items[items.length - 1]; // floating-point safety net
  }

  /** Sign: -1 or +1. */
  sign(): -1 | 1 {
    return this.bool() ? 1 : -1;
  }

  /**
   * Fork a child Rng deterministically derived from this stream. Useful when a
   * generator wants an independent sub-stream (e.g. one per option) without
   * disturbing the parent sequence ordering.
   */
  fork(label: string | number = 0): Rng {
    const mix = (this.nextUint32() ^ hashStringToSeed(String(label))) >>> 0;
    return new Rng(mix);
  }
}

/** Convenience factory. */
export function makeRng(seed: number | string): Rng {
  return new Rng(seed);
}
