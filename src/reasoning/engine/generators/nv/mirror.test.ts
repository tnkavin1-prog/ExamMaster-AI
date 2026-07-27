import { describe, it, expect } from "vitest";
import fc from "fast-check";
import "../index"; // self-register generators
import { generateQuestion, regenerate, grade } from "../../generate";
import { renderSvg } from "../../scene/svg";
import { validateInstance } from "../../validate/invariants";

const GEN = "nv.mirror.letter";

describe("nv.mirror.letter", () => {
  it("produces a valid instance for any seed (property-based)", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 2_000_000_000 }), async (seed) => {
        const q = await generateQuestion(GEN, seed);
        expect(validateInstance(q)).toEqual([]);
        expect(q.options).toHaveLength(4);
        expect(q.options.filter((o) => o.id === q.correctOptionId)).toHaveLength(1);
        for (const o of q.options) {
          expect(o.scene).toBeDefined();
          expect(renderSvg(o.scene!).length).toBeGreaterThan(20);
        }
      }),
      { numRuns: 300 },
    );
  });

  it("is fully deterministic: same seed → identical instance", async () => {
    const a = await generateQuestion(GEN, 4242);
    const b = await generateQuestion(GEN, 4242);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("regenerate(seed) reproduces what the user saw", async () => {
    const original = await generateQuestion(GEN, 77);
    const again = await regenerate(GEN, original.seed);
    expect(again.correctOptionId).toBe(original.correctOptionId);
    expect(renderSvg(again.stem!)).toBe(renderSvg(original.stem!));
  });

  it("grades authoritatively from the seed (server never trusts client)", async () => {
    const q = await generateQuestion(GEN, 999);
    const right = await grade(GEN, q.seed, q.correctOptionId);
    expect(right.correct).toBe(true);
    const wrongId = q.options.find((o) => o.id !== q.correctOptionId)!.id;
    const wrong = await grade(GEN, q.seed, wrongId);
    expect(wrong.correct).toBe(false);
    const skipped = await grade(GEN, q.seed, null);
    expect(skipped.correct).toBe(false);
  });

  it("the correct option is the horizontal mirror, distinct from the traps", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 1_000_000 }), async (seed) => {
        const q = await generateQuestion(GEN, seed);
        const svgs = q.options.map((o) => renderSvg(o.scene!, { palette: "light", decimals: 3 }));
        expect(new Set(svgs).size).toBe(4);
        const correct = q.options.find((o) => o.id === q.correctOptionId)!;
        expect(renderSvg(correct.scene!)).toContain("matrix(-1 0 0 1");
      }),
      { numRuns: 100 },
    );
  });

  it("difficulty increases with glyph count (monotonic)", () => {
    const d1 = mirrorPredict(1);
    const d2 = mirrorPredict(2);
    const d3 = mirrorPredict(3);
    expect(d1).toBeLessThan(d2);
    expect(d2).toBeLessThan(d3);
  });

  it("carries required teaching + a11y metadata", async () => {
    const q = await generateQuestion(GEN, 1);
    expect(q.solutionTrace.length).toBeGreaterThanOrEqual(3);
    expect(String(q.explanation).length).toBeGreaterThan(20);
    expect(q.shortcut).toBeTruthy();
    expect(q.alternativeMethod).toBeTruthy();
    expect(String(q.a11yDescription)).toContain("Mirror-image puzzle");
  });
});

import { getGenerator } from "../../registry";
function mirrorPredict(glyphCount: number): number {
  return getGenerator(GEN).predictDifficulty({ text: "F".repeat(glyphCount), glyphCount, fontSize: 50 });
}
