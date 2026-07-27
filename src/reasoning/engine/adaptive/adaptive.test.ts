import { describe, it, expect } from "vitest";
import "../generators"; // register generators for selectNext
import {
  expectedSuccess,
  updateAbility,
  targetDifficulty,
  masteryPercent,
  emptyAbility,
  selectNext,
} from "./index";

describe("ability math", () => {
  it("expectedSuccess is 0.5 when ability equals difficulty", () => {
    expect(expectedSuccess(0, 0)).toBeCloseTo(0.5, 6);
    expect(expectedSuccess(1.5, 1.5)).toBeCloseTo(0.5, 6);
  });

  it("higher ability ⇒ higher success", () => {
    expect(expectedSuccess(2, 0)).toBeGreaterThan(expectedSuccess(0, 0));
    expect(expectedSuccess(0, 0)).toBeGreaterThan(expectedSuccess(-2, 0));
  });

  it("correct answers raise ability, wrong answers lower it", () => {
    const up = updateAbility(0, 0, true, 0);
    const down = updateAbility(0, 0, false, 0);
    expect(up).toBeGreaterThan(0);
    expect(down).toBeLessThan(0);
  });

  it("ability converges toward true skill under repeated practice", () => {
    // Simulate a user whose true ability is +1.0 answering items at b=0.
    let theta = 0;
    let attempts = 0;
    const trueTheta = 1.0;
    for (let i = 0; i < 300; i++) {
      const pTrue = expectedSuccess(trueTheta, 0);
      // deterministic uniform pseudo-coin in [0,1) (avoids Math.random in tests)
      const raw = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453);
      const u = raw - Math.floor(raw);
      theta = updateAbility(theta, 0, u < pTrue, attempts++);
    }
    // Should land in the neighbourhood of the true ability.
    expect(theta).toBeGreaterThan(0.3);
    expect(theta).toBeLessThan(1.8);
  });

  it("targetDifficulty gives ~75% expected success", () => {
    const theta = 0.8;
    const b = targetDifficulty(theta, 0.75);
    expect(expectedSuccess(theta, b)).toBeCloseTo(0.75, 6);
  });

  it("masteryPercent is monotonic and bounded", () => {
    expect(masteryPercent(-3)).toBeLessThan(masteryPercent(0));
    expect(masteryPercent(0)).toBe(50);
    expect(masteryPercent(3)).toBeLessThanOrEqual(100);
    expect(masteryPercent(-3)).toBeGreaterThanOrEqual(0);
  });
});

describe("selectNext", () => {
  it("returns a valid instance restricted to allowed generators", async () => {
    const sel = await selectNext({
      ability: emptyAbility(),
      allowedGeneratorIds: ["v.series.number", "nv.mirror.letter"],
      step: 0,
      seed: 42,
    });
    expect(["Series", "Mirror Images"]).toContain(sel.topic);
    expect(sel.instance.options).toHaveLength(4);
    expect(sel.instance.options.some((o) => o.id === sel.instance.correctOptionId)).toBe(true);
  });

  it("is deterministic for the same seed + ability", async () => {
    const opts = { ability: emptyAbility(), step: 3, seed: 99 } as const;
    const a = await selectNext({ ...opts });
    const b = await selectNext({ ...opts });
    expect(a.instance.generatorId).toBe(b.instance.generatorId);
    expect(a.instance.seed).toBe(b.instance.seed);
  });

  it("favours weaker topics", async () => {
    const ability = emptyAbility();
    ability.theta["Series"] = -3;
    ability.theta["Mirror Images"] = 3;
    let weakHits = 0;
    for (let s = 0; s < 60; s++) {
      const sel = await selectNext({
        ability,
        allowedGeneratorIds: ["v.series.number", "nv.mirror.letter"],
        step: s,
        seed: s * 31 + 7,
      });
      if (sel.topic === "Series") weakHits++;
    }
    expect(weakHits).toBeGreaterThan(30);
  });
});
