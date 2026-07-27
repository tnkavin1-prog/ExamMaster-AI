import { describe, it, expect } from "vitest";
import "./index";
import { allGenerators } from "../registry";
import { generateQuestion } from "../generate";
import { validateInstance } from "../validate/invariants";

const SEEDS = [0, 1, 2, 3, 7, 13, 17, 23, 37, 42, 67, 89, 107, 131, 163, 211, 293, 367, 461, 521];

describe("bulk generation (Phase 7)", () => {
  const gens = allGenerators();
  const opts = { topicValidation: false, maxAttempts: 3 };

  it("all generators produce 4 options with exactly one correct", async () => {
    const errors: string[] = [];
    for (const gen of gens) {
      for (const seed of [0, 1, 2, 3, 42]) {
        try {
          const q = await generateQuestion(gen.id, seed, opts);
          if (q.options.length !== 4) errors.push(`${gen.id}: ${q.options.length} options`);
          if (q.options.filter(o => o.id === q.correctOptionId).length !== 1)
            errors.push(`${gen.id}: wrong correctOptionId`);
        } catch (e) {
          errors.push(`${gen.id} (seed ${seed}): ${(e as Error).message}`);
        }
      }
    }
    expect(errors).toEqual([]);
  }, 120_000);

  it("all generators carry structuralHash and explanation", async () => {
    const errors: string[] = [];
    for (const gen of gens) {
      const q = await generateQuestion(gen.id, 42, opts);
      if (!q.structuralHash) errors.push(`${gen.id}: missing structuralHash`);
      if (String(q.explanation).length < 30) errors.push(`${gen.id}: explanation too short (${String(q.explanation).length} chars)`);
      if (q.solutionTrace.length === 0) errors.push(`${gen.id}: no solution trace`);
    }
    expect(errors).toEqual([]);
  }, 60_000);

  it("all generators pass universal validation across seeds", async () => {
    const errors: string[] = [];
    for (const gen of gens) {
      for (const seed of SEEDS) {
        try {
          const q = await generateQuestion(gen.id, seed, opts);
          const issues = validateInstance(q);
          if (issues.length > 0) {
            errors.push(`${gen.id} (s=${seed}): ${issues.map(i => i.code).join(", ")}`);
          }
        } catch (e) {
          errors.push(`${gen.id} (s=${seed}): ${(e as Error).message}`);
        }
      }
    }
    if (errors.length > 0) {
      console.error(`Validation failures:\n${errors.slice(0, 30).join("\n")}`);
      if (errors.length > 30) console.error(`... and ${errors.length - 30} more`);
    }
    expect(errors).toEqual([]);
  }, 120_000);

  it("every generator is deterministic for same seed", async () => {
    for (const gen of gens) {
      const a = await generateQuestion(gen.id, 42, opts);
      const b = await generateQuestion(gen.id, 42, opts);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  }, 60_000);

  // --- Large-scale Phase 7 tests (run sequentially since they're expensive) ---

  it("(Phase 7) all generators pass validation across 50 seeds", async () => {
    const errors: string[] = [];
    for (const gen of gens) {
      for (let seed = 0; seed < 50; seed++) {
        try {
          await generateQuestion(gen.id, seed, opts);
        } catch (e) {
          errors.push(`${gen.id} (s=${seed}): ${(e as Error).message}`);
        }
      }
    }
    expect(errors, errors.slice(0, 50).join("\n")).toEqual([]);
  }, 600_000);

  it("(Phase 7) no duplicate structural hashes across 100 seeds per generator", async () => {
    const errors: string[] = [];
    for (const gen of gens) {
      const hashes = new Set<string>();
      for (let seed = 0; seed < 100; seed++) {
        try {
          const q = await generateQuestion(gen.id, seed, opts);
          if (hashes.has(q.structuralHash)) {
            errors.push(`${gen.id}: dup hash at seed ${seed}`);
            break;
          }
          hashes.add(q.structuralHash);
        } catch (e) {
          errors.push(`${gen.id} (s=${seed}): ${(e as Error).message}`);
          break;
        }
      }
    }
    expect(errors, errors.slice(0, 30).join("\n")).toEqual([]);
  }, 600_000);

  it("(Phase 7) all explanations >= 30 chars across 100 seeds", async () => {
    const errors: string[] = [];
    for (const gen of gens) {
      for (let seed = 0; seed < 100; seed++) {
        try {
          const q = await generateQuestion(gen.id, seed, opts);
          if (String(q.explanation).length < 30) {
            errors.push(`${gen.id} (s=${seed}): explanation ${String(q.explanation).length} chars`);
          }
        } catch (e) {
          errors.push(`${gen.id} (s=${seed}): ${(e as Error).message}`);
        }
      }
    }
    expect(errors, errors.slice(0, 50).join("\n")).toEqual([]);
  }, 600_000);
});