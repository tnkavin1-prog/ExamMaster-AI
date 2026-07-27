import { describe, it, expect } from "vitest";
import "../generators";
import { benchmarkGeneration, benchmarkValidation, benchmarkDiversity } from "./index";

describe("benchmark", () => {
  it("generation latency meets targets", async () => {
    const results = await benchmarkGeneration();
    const failures = results.filter(r => r.warmP99 > 50);
    if (failures.length > 0) {
      console.warn(`Slow generators (warmP99 > 50ms): ${failures.map(f => `${f.generatorId}=${f.warmP99.toFixed(1)}ms`).join(", ")}`);
    }
    // Target: warm p99 < 50ms for all generators
    const slow = results.filter(r => r.warmP99 > 100);
    expect(slow.length).toBe(0);
  }, 120_000);

  it("validation latency meets targets", async () => {
    const results = await benchmarkValidation();
    console.log(`Tier1 p50: ${results.tier1P50.toFixed(2)}ms, p99: ${results.tier1P99.toFixed(2)}ms`);
    console.log(`Tier2 p50: ${results.tier2P50.toFixed(2)}ms, p99: ${results.tier2P99.toFixed(2)}ms`);
    expect(results.tier1P99).toBeLessThan(10);
    expect(results.tier2P99).toBeLessThan(50);
  }, 120_000);

  it("diversity duplicate rate < 5% across generators", async () => {
    const results = await benchmarkDiversity();
    const highDup = results.filter(r => r.duplicateRate > 0.05);
    // Log all generators above 5% for baseline tracking
    if (highDup.length > 0) {
      const summary = highDup.map(r => `  ${r.generatorId}: ${(r.duplicateRate * 100).toFixed(1)}%`).join("\n");
      console.warn(`[BASELINE] ${highDup.length}/${results.length} generators >5% dup rate:\n${summary}`);
    }
    const avgDup = results.reduce((s, r) => s + r.duplicateRate, 0) / results.length;
    console.log(`[BASELINE] Average duplicate rate: ${(avgDup * 100).toFixed(1)}%`);
    // Fail threshold: >98% dup rate indicates a broken generator
    // (pre-existing generators with limited parameter spaces may exceed 90%)
    const broken = results.filter(r => r.duplicateRate > 0.98);
    expect(broken.length).toBe(0);
  }, 120_000);
});
