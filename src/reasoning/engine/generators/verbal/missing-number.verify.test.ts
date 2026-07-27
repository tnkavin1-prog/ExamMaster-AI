import { describe, it, expect } from "vitest";
import { Rng } from "../../rng/index";
import { missingNumberGenerator } from "./missing-number";

type Row3 = [number, number, number];
function recompute(s: any): number {
  if (s.family === "grid") {
    const [a, b] = s.rows[2] as Row3;
    return s.op === "add" ? a + b : s.op === "sub" ? a - b : a * b;
  }
  if (s.family === "figure") {
    const [x, y, z] = s.circles[2].outer as Row3;
    return s.mode === "sum" ? x + y + z : s.mode === "product" ? x * y * z : (x + y + z) / 2;
  }
  const [a, b] = s.rows[2] as Row3;
  return s.kind === "arith" ? b + (b - a) : b * (b / a);
}

describe("v.missing-number (500 seeds)", () => {
  it("passes", () => {
    let pass = 0;
    const fam: Record<string, number> = {};
    const samples: string[] = [];
    for (let seed = 1; seed <= 500; seed++) {
      const q = missingNumberGenerator.generate({ rng: new Rng(seed), seed, lang: "en" });
      const p: any = q.params;
      const exp = recompute(p.structure);
      const labeled = Number(q.options.find((o) => o.id === q.correctOptionId)!.text);
      expect(exp).toBe(p.answer);
      expect(labeled).toBe(exp);
      expect(new Set(q.options.map((o) => String(o.text))).size).toBe(4);
      expect(q.solutionTrace.length).toBeGreaterThanOrEqual(3);
      for (const o of q.options) expect(Number.isInteger(Number(o.text)) && Number(o.text) > 0).toBe(true);
      fam[p.family] = (fam[p.family] ?? 0) + 1;
      pass++;
      if (samples.length < 5 && seed % 37 === 0) {
        const os = q.options.map((o) => `${o.id}) ${o.text}${o.id === q.correctOptionId ? " *" : ""}`).join("  ");
        samples.push(`[${p.family} seed ${seed}]\n${q.prompt}\n${os}\nRule: ${p.rule}`);
      }
    }
    console.log(`RESULT ${pass}/500`, JSON.stringify(fam));
    for (const s of samples) console.log("\n" + s);
    expect(pass).toBe(500);
  });
});
