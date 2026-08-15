import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt, type Point } from "../../core/geometry";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

const W = 200;
const H = 170;

/** Exact triangle count for the cevian-fan construction. */
export function triangleCount(segments: number): number {
  const pointsOnBase = segments + 1;
  return (pointsOnBase * (pointsOnBase - 1)) / 2;
}

/** Triangle count for quadrilateral with both diagonals: always 4. */
function quadWithDiagonalsCount(): number {
  return 4;
}

/** Triangle count for triangle + 1 median: produces exactly 2 equal-area triangles. */
function medianTriangleCount(): number {
  return 2;
}

/** Triangle count for triangle + 2 medians: produces exactly 4 triangles. */
function twoMedianCount(): number {
  return 4;
}

/** Triangle count for triangle with all 3 medians: produces exactly 6 small triangles. */
function threeMedianCount(): number {
  return 6;
}
/** Triangle count for triangle with 4 cevians from one vertex: 10 triangles. */
function fourMedianCount(): number {
  return 10;
}

type FigureType = "cevian-fan" | "quad-diagonals" | "triangle-medians";

type TriCfg =
  | { type: "cevian-fan"; segments: number }
  | { type: "quad-diagonals" }
  | { type: "triangle-medians"; medianCount: number };

function generateScene(cfg: TriCfg): { scene: Scene; answer: number } {
  switch (cfg.type) {
    case "cevian-fan": {
      const { segments } = cfg;
      const answer = triangleCount(segments);
      const apex: Point = pt(W / 2, 18);
      const baseY = H - 24;
      const baseLeft = 24;
      const baseRight = W - 24;
      const basePoints: Point[] = [];
      for (let i = 0; i <= segments; i++) {
        const x = baseLeft + ((baseRight - baseLeft) * i) / segments;
        basePoints.push(pt(x, baseY));
      }
      const nodes: SceneNode[] = [];
      nodes.push({ kind: "line", a: basePoints[0], b: basePoints[segments], style: { stroke: "ink", strokeWidth: 2.5 } });
      for (let i = 0; i <= segments; i++) {
        nodes.push({ kind: "line", a: apex, b: basePoints[i], style: { stroke: "ink", strokeWidth: i === 0 || i === segments ? 2.5 : 1.6 } });
      }
      return {
        scene: { width: W, height: H, nodes, label: `Cevian fan with ${segments} base segments` },
        answer,
      };
    }
    case "quad-diagonals": {
      const answer = quadWithDiagonalsCount();
      const cx = W / 2, cy = H / 2;
      const hw = 70, hh = 50;
      const tl = pt(cx - hw, cy - hh);
      const tr = pt(cx + hw, cy - hh);
      const bl = pt(cx - hw, cy + hh);
      const br = pt(cx + hw, cy + hh);
      const nodes: SceneNode[] = [
        { kind: "polygon", points: [tl, tr, br, bl], style: { stroke: "ink", strokeWidth: 2.5, fill: "none" } },
        { kind: "line", a: tl, b: br, style: { stroke: "ink", strokeWidth: 1.6 } },
        { kind: "line", a: tr, b: bl, style: { stroke: "ink", strokeWidth: 1.6 } },
      ];
      return {
        scene: { width: W, height: H, nodes, label: "Quadrilateral with both diagonals" },
        answer,
      };
    }
    case "triangle-medians": {
      const { medianCount } = cfg;
      const answer = medianCount === 1 ? medianTriangleCount() : medianCount === 2 ? twoMedianCount() : medianCount === 3 ? threeMedianCount() : fourMedianCount();
      const cx = W / 2;
      const top = pt(cx, 18);
      const left = pt(cx - 80, H - 24);
      const right = pt(cx + 80, H - 24);
      const nodes: SceneNode[] = [
        { kind: "polygon", points: [top, left, right], style: { stroke: "ink", strokeWidth: 2.5, fill: "none" } },
      ];
            const baseY = H - 24;
      const midY = (18 + baseY) / 2;
      if (medianCount === 1) {
        // 1 median (apex -> midpoint of base): splits the triangle into 2 regions.
        nodes.push({ kind: "line", a: top, b: pt(cx, baseY), style: { stroke: "ink", strokeWidth: 1.6 } });
      } else if (medianCount === 2) {
        // 2 medians (apex + right vertex): they cross at the centroid -> exactly 4 triangles.
        nodes.push({ kind: "line", a: top, b: pt(cx, baseY), style: { stroke: "ink", strokeWidth: 1.6 } });
        nodes.push({ kind: "line", a: right, b: pt(cx - 40, midY), style: { stroke: "ink", strokeWidth: 1.6 } });
      } else if (medianCount === 3) {
        // All 3 medians -> 6 small triangles around the centroid.
        nodes.push({ kind: "line", a: top, b: pt(cx, baseY), style: { stroke: "ink", strokeWidth: 1.6 } });
        nodes.push({ kind: "line", a: left, b: pt(cx + 40, midY), style: { stroke: "ink", strokeWidth: 1.6 } });
        nodes.push({ kind: "line", a: right, b: pt(cx - 40, midY), style: { stroke: "ink", strokeWidth: 1.6 } });
      } else {
        // 4 cevians from the apex to 4 evenly-spaced base points -> C(5,2) = 10 triangles.
        for (let i = 1; i <= 4; i++) {
          const x = (cx - 80) + (160 * i) / 5;
          nodes.push({ kind: "line", a: top, b: pt(x, baseY), style: { stroke: "ink", strokeWidth: 1.6 } });
        }
      }
      return {
        scene: { width: W, height: H, nodes, label: `Triangle with ${medianCount} cevian${medianCount > 1 ? "s" : ""}` },
        answer,
      };
    }
  }
}

export const countTrianglesGenerator: Generator = {
  id: "nv.count.triangles",
  topic: "Counting Figures",
  subtopic: "Count the Triangles",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    const figType: FigureType = rng.weighted(["cevian-fan", "quad-diagonals", "triangle-medians"], [4, 1, 2]);

    let cfg: TriCfg;
    let explainExtra = "";

    switch (figType) {
      case "cevian-fan": {
        const segments = rng.int(2, 8);
        cfg = { type: "cevian-fan", segments };
        break;
      }
      case "quad-diagonals": {
        cfg = { type: "quad-diagonals" };
        break;
      }
      case "triangle-medians": {
        const medianCount = rng.weighted([1, 2, 3, 4], [2, 3, 2, 1]);
        cfg = { type: "triangle-medians", medianCount };
        break;
      }
    }

    const { scene: stem, answer } = generateScene(cfg);

    const candidates: Array<{ v: number; why: string }> = [
      { v: answer - 1, why: "Missed one triangle" },
      { v: answer + 1, why: "Double-counted one triangle" },
      { v: answer + answer, why: "Added instead of counting systematically" },
    ];
    if (cfg.type === "cevian-fan") {
      const s = cfg.segments;
      candidates.push(
        { v: s, why: "Counted only the smallest (unit) triangles" },
        { v: s + 1, why: "Counted the base points instead" },
      );
    } else if (cfg.type === "quad-diagonals") {
      candidates.push(
        { v: 2, why: "Counted only the two large triangles formed by the first diagonal" },
        { v: 8, why: "Counted each half-triangle separately" },
      );
    } else {
      const m = cfg.medianCount;
      candidates.push(
        { v: m, why: "Counted only the smallest triangles formed by the medians" },
        { v: m + 1, why: "Miscounted the regions" },
      );
    }

    const seen = new Set<number>([answer]);
    const wrongs: Array<{ v: number; correct: false; why: string }> = [];
    for (const c of rng.shuffle(candidates)) {
      if (c.v > 0 && !seen.has(c.v)) {
        seen.add(c.v);
        wrongs.push({ v: c.v, correct: false, why: c.why });
      }
      if (wrongs.length === 3) break;
    }
    let delta = 2;
    while (wrongs.length < 3) {
      const v = answer + delta;
      if (v > 0 && !seen.has(v)) {
        seen.add(v);
        wrongs.push({ v, correct: false, why: "A close but incorrect total" });
      }
      delta = delta > 0 ? -delta : -delta + 1;
    }

    const all = rng.shuffle([{ v: answer, correct: true, why: undefined as string | undefined }, ...wrongs]);
    const ids = ["A", "B", "C", "D"];
    const options: Option[] = all.map((o, i) => ({
      id: ids[i],
      text: String(o.v),
      misconception: o.correct ? undefined : o.why,
    }));
    const correctOptionId = ids[all.findIndex((o) => o.correct)];

    let trace: Step[];
    if (cfg.type === "cevian-fan") {
      const s = cfg.segments;
      trace = [
        { text: `Every triangle uses the top vertex and a piece of the base between two marked base points.` },
        { text: `There are ${s + 1} points along the base, so the number of triangles is C(${s + 1}, 2).` },
        { text: `C(${s + 1}, 2) = ${s + 1} × ${s} / 2 = ${answer}.` },
      ];
    } else if (cfg.type === "quad-diagonals") {
      trace = [
        { text: `The quadrilateral is divided by its two diagonals into 4 non-overlapping triangles.` },
        { text: `The diagonals cross at the centre, creating 4 triangular regions.` },
        { text: `No other triangles exist — the count is exactly 4.` },
      ];
    } else {
      const m = cfg.medianCount;
      if (m === 1) {
        trace = [
          { text: `The median divides the triangle into 2 smaller triangles of equal area.` },
          { text: `No other triangles overlap — the count is exactly 2.` },
        ];
      } else if (m === 2) {
        trace = [
          { text: `Two medians divide the triangle into 4 smaller triangles.` },
          { text: `Each median connects a vertex to the midpoint of the opposite side.` },
          { text: `They intersect to create exactly 4 triangular regions.` },
        ];
      } else if (m === 3) {
        trace = [
          { text: `All three medians divide the triangle into 6 smaller triangles of equal area.` },
          { text: `The medians intersect at the centroid, splitting the triangle into 6 regions.` },
          { text: `Count = 6 triangles.` },
        ];
      } else {
        trace = [
          { text: `Four cevians from the top vertex divide the triangle into 5 strips on the base.` },
          { text: `Every triangle uses the apex and a pair of the 5 base points: C(5,2) = 10.` },
          { text: `Count = 10 triangles.` },
        ];
      }
    }

    const params = { ...cfg };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: "MEDIUM",
      estimatedTimeSec: 35,
      learningObjective: "Count triangles in composite figures systematically.",
      prompt: "How many triangles are there in the figure?",
      stem,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Every triangle must be counted exactly once. ${explainExtra} The answer is ${answer}.`,
      alternativeMethod: `Label all vertices and list every combination of three points that are connected to form a triangle.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      diversityAttempt: 0,
      structuralHash: structuralHash({ g: "nv.count.triangles", ...cfg }),
      a11yDescription: `Counting-figures puzzle. Count the total number of triangles of all sizes.`,
    };
  },

    predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { type: string; segments?: number; medianCount?: number };
    if (p.type === "quad-diagonals") return -0.5;
    if (p.type === "triangle-medians") return (p.medianCount ?? 1) * 0.2;
    // cevian-fan: segments can be 8 → -1 + 0.6*8 = 3.8 > 3 → clamp into [-3,3].
    return Math.max(-3, Math.min(3, -1.0 + 0.6 * (p.segments ?? 2)));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { type: string; segments?: number; medianCount?: number };
      return `count-triangles:type=${p.type}:segments=${p.segments ?? 0}:medians=${p.medianCount ?? 0}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(countTrianglesGenerator);
