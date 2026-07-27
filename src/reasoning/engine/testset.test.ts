import { describe, it, expect } from "vitest";
import "./generators";
import { generateTestSet, inBand, type Band } from "./testset";
import { validateInstance } from "./validate/invariants";

describe("generateTestSet", () => {
  it("returns exactly `count` distinct valid questions", async () => {
    const set = await generateTestSet({ band: "mixed", count: 25, seed: 7 });
    expect(set).toHaveLength(25);
    const hashes = new Set(set.map((q) => q.structuralHash));
    expect(hashes.size).toBe(25);
    for (const q of set) expect(validateInstance(q)).toEqual([]);
  });

  it("is deterministic for the same seed", async () => {
    const a = await generateTestSet({ band: "medium", count: 10, seed: 99 });
    const b = await generateTestSet({ band: "medium", count: 10, seed: 99 });
    expect(a.map((q) => `${q.generatorId}:${q.seed}`)).toEqual(b.map((q) => `${q.generatorId}:${q.seed}`));
  });

  it("respects the easy band (most questions in-band)", async () => {
    const set = await generateTestSet({ band: "easy", count: 20, seed: 3 });
    const inEasy = set.filter((q) => inBand(q.difficulty, "easy")).length;
    expect(inEasy).toBeGreaterThanOrEqual(16);
  });

  it("respects the hard band when restricted to capable generators", async () => {
    const set = await generateTestSet({
      band: "hard",
      count: 12,
      seed: 5,
      generatorIds: ["nv.count.triangles", "nv.matrix.3x3", "v.series.alphanumeric"],
    });
    const inHard = set.filter((q) => inBand(q.difficulty, "hard")).length;
    expect(inHard).toBeGreaterThanOrEqual(8);
  });

  it("restricts to the selected generators", async () => {
    const ids = ["v.series.number", "nv.mirror.letter"];
    const set = await generateTestSet({ band: "mixed", count: 15, seed: 11, generatorIds: ids });
    for (const q of set) expect(ids).toContain(q.generatorId);
  });

  it("provides topic variety in a mixed full-bank set", async () => {
    const set = await generateTestSet({ band: "mixed", count: 25, seed: 21 });
    const topics = new Set(set.map((q) => q.topic));
    expect(topics.size).toBeGreaterThanOrEqual(6);
  });
});
