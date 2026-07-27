import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { Rng, makeRng, hashStringToSeed } from "./index";

describe("Rng determinism", () => {
  it("same seed → identical stream", () => {
    const a = new Rng(12345);
    const b = new Rng(12345);
    const sa = Array.from({ length: 100 }, () => a.next());
    const sb = Array.from({ length: 100 }, () => b.next());
    expect(sa).toEqual(sb);
  });

  it("different seeds → different streams (overwhelmingly)", () => {
    const a = Array.from({ length: 50 }, (_, i) => new Rng(i).next());
    const unique = new Set(a);
    expect(unique.size).toBeGreaterThan(45);
  });

  it("string seed is hashed deterministically", () => {
    expect(new Rng("hello").seed).toBe(hashStringToSeed("hello"));
    const a = Array.from({ length: 20 }, () => makeRng("nv.mirror:42").next());
    const b = Array.from({ length: 20 }, () => makeRng("nv.mirror:42").next());
    expect(a).toEqual(b);
  });

  it("next() always in [0,1)", () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const r = new Rng(seed);
        for (let i = 0; i < 200; i++) {
          const v = r.next();
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThan(1);
        }
      }),
      { numRuns: 50 },
    );
  });

  it("int(min,max) stays within inclusive bounds", () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer({ min: -50, max: 50 }), fc.integer({ min: 0, max: 100 }), (seed, min, span) => {
        const r = new Rng(seed);
        const max = min + span;
        for (let i = 0; i < 100; i++) {
          const v = r.int(min, max);
          expect(v).toBeGreaterThanOrEqual(min);
          expect(v).toBeLessThanOrEqual(max);
          expect(Number.isInteger(v)).toBe(true);
        }
      }),
      { numRuns: 50 },
    );
  });

  it("shuffle is a permutation and does not mutate input", () => {
    fc.assert(
      fc.property(fc.integer(), fc.array(fc.integer(), { minLength: 0, maxLength: 30 }), (seed, arr) => {
        const r = new Rng(seed);
        const copy = arr.slice();
        const out = r.shuffle(arr);
        expect(arr).toEqual(copy); // input untouched
        expect(out.slice().sort((a, b) => a - b)).toEqual(copy.slice().sort((a, b) => a - b));
      }),
      { numRuns: 50 },
    );
  });

  it("sample returns k distinct elements", () => {
    const r = new Rng(7);
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const s = r.sample(items, 3);
    expect(s).toHaveLength(3);
    expect(new Set(s).size).toBe(3);
  });

  it("weighted respects zero weights", () => {
    const r = new Rng(99);
    const counts = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 1000; i++) {
      const x = r.weighted(["a", "b", "c"] as const, [1, 0, 1]);
      counts[x]++;
    }
    expect(counts.b).toBe(0);
    expect(counts.a).toBeGreaterThan(0);
    expect(counts.c).toBeGreaterThan(0);
  });

  it("fork produces an independent but deterministic sub-stream", () => {
    const parent1 = new Rng(5);
    const parent2 = new Rng(5);
    const c1 = parent1.fork("opt").next();
    const c2 = parent2.fork("opt").next();
    expect(c1).toEqual(c2);
  });
});
