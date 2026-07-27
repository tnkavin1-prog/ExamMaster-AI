import { Rng } from "../../rng/index";
import { letterAnalogyGenerator, mixedAnalogyGenerator } from "./analogy-variations";

// ---- Independent recomputation helpers (do NOT reuse generator internals) --
const pos = (c: string): number => c.charCodeAt(0) - 64;
const letter = (p: number): string => String.fromCharCode((((p - 1) % 26) + 26) % 26 + 65);
const shiftGroup = (g: string, k: number) => g.split("").map((c) => letter(pos(c) + k)).join("");
const reverseGroup = (g: string) => g.split("").reverse().join("");
const oppositeGroup = (g: string) => g.split("").map((c) => letter(27 - pos(c))).join("");

function correctText(q: any): string {
  return String(q.options.find((o: any) => o.id === q.correctOptionId).text);
}
function fourDistinct(q: any): boolean {
  return new Set(q.options.map((o: any) => String(o.text))).size === 4 && q.options.length === 4;
}

// ---- Generator 1: v.analogy.letter ----------------------------------------
function verifyLetter(): number {
  let pass = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const q = letterAnalogyGenerator.generate({ rng: new Rng(seed), seed, lang: "en" });
    const p: any = q.params;
    // Recompute the transform from group1 -> group2, then apply to group3.
    let recomputed: string;
    if (p.group2 === reverseGroup(p.group1)) {
      // Could be reverse OR (for some groups) also match a shift; disambiguate by kind.
    }
    if (p.kind === "reverse") recomputed = reverseGroup(p.group3);
    else if (p.kind === "opposite") recomputed = oppositeGroup(p.group3);
    else recomputed = shiftGroup(p.group3, p.k);

    // Independent check that the SHOWN example is consistent with kind/k.
    let exampleOk: boolean;
    if (p.kind === "reverse") exampleOk = p.group2 === reverseGroup(p.group1);
    else if (p.kind === "opposite") exampleOk = p.group2 === oppositeGroup(p.group1);
    else exampleOk = p.group2 === shiftGroup(p.group1, p.k);

    const ans = correctText(q);
    const ok =
      exampleOk &&
      ans === recomputed &&
      ans === p.answer &&
      fourDistinct(q) &&
      q.solutionTrace.length >= 3 &&
      q.correctOptionId &&
      typeof q.explanation === "string";
    if (ok) pass++;
    else if (pass < 495) {
      console.log(`LETTER FAIL seed=${seed} kind=${p.kind} k=${p.k} g1=${p.group1} g2=${p.group2} g3=${p.group3} ans=${ans} recomputed=${recomputed} exampleOk=${exampleOk} distinct=${fourDistinct(q)}`);
    }
  }
  return pass;
}

// ---- Generator 2: v.analogy.mixed -----------------------------------------
const HOLDS: Record<string, (a: number, b: number) => boolean> = {
  doubling: (a, b) => b === 2 * a,
  tripling: (a, b) => b === 3 * a,
  square: (a, b) => b === a * a,
  "add-ten": (a, b) => b === a + 10,
  "plus-five": (a, b) => b === a + 5,
  successor: (a, b) => b === a + 1,
};

function verifyMixed(): { pass: number; numLetter: number; choosePair: number } {
  let pass = 0;
  let numLetter = 0;
  let choosePair = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const q = mixedAnalogyGenerator.generate({ rng: new Rng(seed), seed, lang: "en" });
    const p: any = q.params;
    const ans = correctText(q);
    let ok = fourDistinct(q) && q.solutionTrace.length >= 3 && !!q.correctOptionId;

    if (p.mode === "num-letter") {
      numLetter++;
      // Recompute from term1->term2 rule applied to term3.
      const t1 = p.term1 as string, t3 = p.term3 as string;
      const L1 = t1[0], n1 = Number(t1.slice(1));
      const L3 = t3[0], n3 = Number(t3.slice(1));
      const t2 = p.term2 as string;
      const L2 = t2[0], n2 = Number(t2.slice(1));
      const kL = pos(L2) - pos(L1); // may differ by ±26; normalize
      const kLn = ((kL % 26) + 26) % 26;
      const recLetter = letter(((pos(L3) - 1 + kLn) % 26) + 1);
      const numK = Number(p.numK);
      const recNum = p.numOp === "add" ? n3 + numK : n3 * numK;
      // sanity: the stored kL should reproduce term2 letter
      const storedLetterOk = letter(((pos(L1) - 1 + (((p.kL % 26) + 26) % 26)) % 26) + 1) === L2;
      const numRuleOk = (p.numOp === "add" ? n1 + numK : n1 * numK) === n2;
      const recomputed = `${recLetter}${recNum}`;
      ok = ok && recomputed === ans && ans === p.answer && storedLetterOk && numRuleOk;
      if (!ok && pass < 495) console.log(`MIXED(a) FAIL seed=${seed} t1=${t1} t2=${t2} t3=${t3} ans=${ans} rec=${recomputed} storedLetterOk=${storedLetterOk} numRuleOk=${numRuleOk} distinct=${fourDistinct(q)}`);
    } else {
      choosePair++;
      const holds = HOLDS[p.relation];
      // Exactly one option must satisfy the base relation, and it must be the correct one.
      const matches = q.options.filter((o: any) => {
        const [a, b] = String(o.text).split(" : ").map(Number);
        return holds(a, b);
      });
      const correctSatisfies = (() => {
        const [a, b] = ans.split(" : ").map(Number);
        return holds(a, b);
      })();
      // Base pair itself satisfies the relation (consistency of setup).
      const baseOk = holds(p.basePair[0], p.basePair[1]);
      ok = ok && matches.length === 1 && correctSatisfies && matches[0].id === q.correctOptionId && baseOk;
      if (!ok && pass < 495) console.log(`MIXED(b) FAIL seed=${seed} rel=${p.relation} base=${p.basePair} ans=${ans} matches=${matches.length} distinct=${fourDistinct(q)}`);
    }
    if (ok) pass++;
  }
  return { pass, numLetter, choosePair };
}

const l = verifyLetter();
const m = verifyMixed();
console.log(`v.analogy.letter RESULT ${l}/500`);
console.log(`v.analogy.mixed  RESULT ${m.pass}/500  (num-letter=${m.numLetter}, choose-pair=${m.choosePair})`);

// A couple of readable samples.
for (const seed of [7, 42]) {
  const q1 = letterAnalogyGenerator.generate({ rng: new Rng(seed), seed, lang: "en" });
  const q2 = mixedAnalogyGenerator.generate({ rng: new Rng(seed), seed, lang: "en" });
  const fmt = (q: any) => q.options.map((o: any) => `${o.id}) ${o.text}${o.id === q.correctOptionId ? " *" : ""}`).join("  ");
  console.log(`\n[letter seed ${seed}] ${q1.prompt}\n  ${fmt(q1)}`);
  console.log(`[mixed  seed ${seed}] ${q2.prompt}\n  ${fmt(q2)}`);
}

if (l !== 500 || m.pass !== 500) process.exit(1);
