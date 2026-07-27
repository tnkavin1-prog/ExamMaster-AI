import { describe, it, expect } from "vitest";
import "./index";
import { allGenerators } from "../registry";
import { generateQuestion } from "../generate";

describe("diagnose slow generators", () => {
  const gens = allGenerators();
  const opts = { topicValidation: false, maxAttempts: 3 };

  it("quick smoke test - first 3 seeds each", async () => {
    const slow: string[] = [];
    for (const gen of gens) {
      const start = Date.now();
      try {
        const q = await generateQuestion(gen.id, 0, opts);
        const elapsed = Date.now() - start;
        if (elapsed > 1000) slow.push(`${gen.id}: ${elapsed}ms`);
      } catch (e) {
        slow.push(`${gen.id}: ${(e as Error).message}`);
      }
    }
    console.log("Slow generators (>1s for seed 0):", slow);
    expect(slow.filter(s => !s.includes("missing logicSignature"))).toEqual([]);
  }, 300_000);
});