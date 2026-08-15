import { describe, it, expect } from "vitest";
import fc from "fast-check";
import "../index";
import { generateQuestion, regenerate, grade } from "../../generate";
import { renderSvg } from "../../scene/svg";
import { validateInstance } from "../../validate/invariants";
import { allGenerators } from "../../registry";
import { triangleCount } from "./count-triangles";

const NV_GENERATORS = [
  "nv.mirror.letter",
  "nv.mirror.figure",
  "nv.water.letter",
  "nv.matrix.3x3",
  "nv.count.triangles",
  "nv.count.squares",
  "nv.count.rectangles",
];

describe("non-verbal generators — universal contract", () => {
  for (const id of NV_GENERATORS) {
    describe(id, () => {
      it("produces a valid instance for any seed", async () => {
        await fc.assert(
          fc.asyncProperty(fc.integer({ min: 0, max: 2_000_000_000 }), async (seed) => {
            const q = await generateQuestion(id, seed, { diversity: false });
            expect(validateInstance(q)).toEqual([]);
            expect(q.options).toHaveLength(4);
            expect(q.options.filter((o) => o.id === q.correctOptionId)).toHaveLength(1);
          }),
          { numRuns: 200 },
        );
      });

      it("is deterministic and regenerable from the seed", async () => {
        const opts = { diversity: false as const };
        const a = await generateQuestion(id, 123456, opts);
        const b = await regenerate(id, a.seed, opts);
        expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      });

      it("grades authoritatively from the seed", async () => {
        const opts = { diversity: false as const };
        const q = await generateQuestion(id, 55, opts);
        const result1 = await grade(id, q.seed, q.correctOptionId, opts);
        expect(result1.correct).toBe(true);
        const wrong = q.options.find((o) => o.id !== q.correctOptionId)!.id;
        const result2 = await grade(id, q.seed, wrong, opts);
        expect(result2.correct).toBe(false);
        const result3 = await grade(id, q.seed, null, opts);
        expect(result3.correct).toBe(false);
      });

      it("has 4 distinct options", async () => {
        await fc.assert(
          fc.asyncProperty(fc.integer({ min: 0, max: 1_000_000 }), async (seed) => {
            const q = await generateQuestion(id, seed, { diversity: false });
            const sig = q.options.map((o) =>
              o.scene ? renderSvg(o.scene, { decimals: 3 }) : String(o.text),
            );
            expect(new Set(sig).size).toBe(4);
          }),
          { numRuns: 80 },
        );
      });

      it("carries teaching + a11y metadata", async () => {
        const q = await generateQuestion(id, 9);
        expect(q.solutionTrace.length).toBeGreaterThanOrEqual(3);
        expect(String(q.explanation).length).toBeGreaterThan(20);
        expect(String(q.a11yDescription).length).toBeGreaterThan(20);
      });
    });
  }
});

import { squareCount, rectangleCount } from "./count-shapes";

describe("nv.count.squares / rectangles — provable counts", () => {
  it("square counts match known cases", () => {
    expect(squareCount(2)).toBe(5);
    expect(squareCount(3)).toBe(14);
    expect(squareCount(4)).toBe(30);
    expect(squareCount(5)).toBe(55);
  });
  it("rectangle counts match known cases", () => {
    expect(rectangleCount(2, 2)).toBe(9);
    expect(rectangleCount(2, 3)).toBe(18);
    expect(rectangleCount(3, 3)).toBe(36);
    expect(rectangleCount(3, 4)).toBe(60);
  });
  it("the correct option always equals the formula", async () => {
    for (let seed = 0; seed < 60; seed++) {
      const sq = await generateQuestion("nv.count.squares", seed * 101 + 1);
      const n = (sq.params as { n: number }).n;
      expect(Number(sq.options.find((o) => o.id === sq.correctOptionId)!.text)).toBe(squareCount(n));
      const rc = await generateQuestion("nv.count.rectangles", seed * 211 + 3);
      const p = rc.params as { rows: number; cols: number };
      expect(Number(rc.options.find((o) => o.id === rc.correctOptionId)!.text)).toBe(rectangleCount(p.rows, p.cols));
    }
  });
});

describe("nv.count.triangles — provable count", () => {
  it("C(s+1,2) formula matches known small cases", () => {
    expect(triangleCount(1)).toBe(1);
    expect(triangleCount(2)).toBe(3);
    expect(triangleCount(3)).toBe(6);
    expect(triangleCount(4)).toBe(10);
    expect(triangleCount(5)).toBe(15);
  });

  it("the correct option always equals the formula", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 1_000_000 }), async (seed) => {
        const q = await generateQuestion("nv.count.triangles", seed, { diversity: false });
        const p = q.params as { type: string; segments?: number; medianCount?: number };
        const correctText = q.options.find((o) => o.id === q.correctOptionId)!.text;
        const expected = p.type === "quad-diagonals" ? 4
          : p.type === "triangle-medians" ? [2, 4, 6, 10][(p.medianCount ?? 1) - 1]
          : triangleCount(p.segments ?? 0);
        expect(Number(correctText)).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });
});

describe("nv.matrix.3x3 — correct option is a pure rotation (not mirrored)", () => {
  it("correct option never contains a reflection matrix", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 1_000_000 }), async (seed) => {
        const q = await generateQuestion("nv.matrix.3x3", seed, { diversity: false });
        const correct = q.options.find((o) => o.id === q.correctOptionId)!;
        const svg = renderSvg(correct.scene!);
        expect(svg).not.toContain("matrix(-1 0 0 1");
      }),
      { numRuns: 100 },
    );
  });
});

describe("registry", () => {
  it("registered the expected non-verbal generators", () => {
    const ids = allGenerators().map((g) => g.id);
    for (const id of NV_GENERATORS) expect(ids).toContain(id);
  });
});
