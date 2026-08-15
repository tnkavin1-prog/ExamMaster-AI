import { describe, it, expect } from "vitest";
import { Rng } from "@/reasoning/engine/rng";
import { tokenize } from "./tokenizer";

describe("tokenizer", () => {
  it("splits prose into sentences", () => {
    const out = tokenize(
      "The National Green Hydrogen Mission aims to achieve 5 MMT by 2030. It is administered by the Ministry of New and Renewable Energy.",
    );
    expect(out).toHaveLength(2);
  });

  it("does not split on decimal points", () => {
    const out = tokenize("The installed capacity target is 2.5 GW which is ambitious. This threshold remains significant.");
    expect(out).toHaveLength(2);
    expect(out[0]).toContain("2.5 GW");
  });

  it("collapses extra whitespace and newlines", () => {
    const out = tokenize("One  sentence   follows another carefully here.\n  Second sentence follows immediately after that.");
    expect(out[0]).toBe("One sentence follows another carefully here.");
    expect(out[1]).toBe("Second sentence follows immediately after that.");
  });

  it("drops sentences outside the 30-280 char band", () => {
    expect(tokenize("Too short.")).toEqual([]);
    expect(tokenize("x".repeat(300) + ".")).toEqual([]);
  });

  it("returns empty for empty input", () => {
    expect(tokenize("")).toEqual([]);
    expect(tokenize("   ")).toEqual([]);
  });
});