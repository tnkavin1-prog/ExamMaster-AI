// ============================================================================
// v.arithmetic.speed_dist — Speed, Distance & Time.
// ----------------------------------------------------------------------------
// Types: basic (find speed/dist/time), relative (approaching/overtaking),
// train (platform/bridge), boat-stream (upstream/downstream).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI"];

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

interface SDProblem { params: Record<string, unknown>; prompt: string; answer: number; distractorCandidates: Array<{ value: number; misconception: string }>; trace: Step[]; explanation: string; shortcut: string; alternative: string; a11y: string; }

function buildSDProblem(rng: GenContext["rng"]): SDProblem {
  const type = rng.pick(["basic_speed", "basic_dist", "basic_time", "relative", "train", "boat"]);

  if (type === "basic_speed") {
    const d = rng.pick([100, 120, 150, 200, 250, 300]);
    const t = rng.pick([2, 3, 4, 5]);
    const s = Math.round(d / t);
    return {
      params: { type, d, t, s },
      prompt: `A car travels ${d} km in ${t} hours. What is its speed?`,
      answer: s,
      distractorCandidates: [
        { value: d * t, misconception: "Multiplied distance by time instead of dividing" },
        { value: t, misconception: "Gave the time instead of speed" },
        { value: d, misconception: "Gave the distance instead of speed" },
        { value: Math.round(d / (t + 1)), misconception: "Used wrong time in calculation" },
      ],
      trace: [{ text: `Speed = Distance / Time = ${d} km / ${t} hr = ${s} km/h.` }],
      explanation: `Using the formula Speed = Distance ÷ Time: ${d} km ÷ ${t} hours = ${s} km/h.`,
      shortcut: `S = D/T = ${d}/${t} = ${s}.`,
      alternative: `Distance per hour = ${d}/${t} = ${s} km.`,
      a11y: `Speed: ${d} km in ${t} hours. Find speed.`,
    };
  }

  if (type === "basic_dist") {
    const s = rng.pick([40, 50, 60, 70, 80]);
    const t = rng.pick([2, 3, 4, 5]);
    const d = s * t;
    return {
      params: { type, s, t, d },
      prompt: `A train travels at ${s} km/h for ${t} hours. How far does it travel?`,
      answer: d,
      distractorCandidates: [
        { value: s, misconception: "Gave the speed instead of distance" },
        { value: t, misconception: "Gave the time instead of distance" },
        { value: Math.round(s / t), misconception: "Divided speed by time instead of multiplying" },
        { value: s + t, misconception: "Added speed and time instead of multiplying" },
      ],
      trace: [{ text: `Distance = Speed × Time = ${s} × ${t} = ${d} km.` }],
      explanation: `Using the formula Distance = Speed × Time: ${s} km/h × ${t} hours = ${d} km.`,
      shortcut: `D = S × T = ${s} × ${t} = ${d}.`,
      alternative: `In 1 hour it goes ${s} km, in ${t} hours it goes ${t} × ${s} = ${d} km.`,
      a11y: `Distance: ${s} km/h for ${t} hours. Find distance.`,
    };
  }

  if (type === "basic_time") {
    const d = rng.pick([150, 200, 250, 300, 400]);
    const s = rng.pick([40, 50, 60, 75, 80]);
    const t = Math.round(d / s);
    return {
      params: { type, d, s, t },
      prompt: `How long will it take to cover ${d} km at ${s} km/h?`,
      answer: t,
      distractorCandidates: [
        { value: d * s, misconception: "Multiplied instead of dividing" },
        { value: s, misconception: "Gave the speed instead of time" },
        { value: d, misconception: "Gave the distance instead of time" },
        { value: Math.round(d / (s + 10)), misconception: "Used wrong speed" },
      ],
      trace: [{ text: `Time = Distance / Speed = ${d} / ${s} = ${t} hours.` }],
      explanation: `Using the formula Time = Distance ÷ Speed: ${d} km ÷ ${s} km/h = ${t} hours.`,
      shortcut: `T = D/S = ${d}/${s} = ${t}.`,
      alternative: `At ${s} km/h, 1 km takes 1/${s} hours. ${d} km takes ${d} × 1/${s} = ${t} hours.`,
      a11y: `Time: ${d} km at ${s} km/h. Find time.`,
    };
  }

  if (type === "relative") {
    const s1 = rng.pick([30, 40, 50, 60]);
    const s2 = rng.pick([40, 50, 60, 70, 80].filter(x => x !== s1));
    const d = rng.pick([200, 300, 400, 500, 600]);
    const relSpeed = s1 + s2;
    const t = Math.round(d / relSpeed);
    return {
      params: { type, s1, s2, d, relSpeed, t },
      prompt: `Two trains start from stations ${d} km apart and travel towards each other at ${s1} km/h and ${s2} km/h. When will they meet?`,
      answer: t,
      distractorCandidates: [
        { value: Math.round(d / Math.abs(s1 - s2)), misconception: "Used relative speed for same direction instead of opposite" },
        { value: Math.round(d / s1), misconception: "Used only one train's speed" },
        { value: Math.round(d / s2), misconception: "Used only the other train's speed" },
        { value: Math.round(d / (s1 + s2) * 60), misconception: "Gave time in minutes instead of hours" },
      ],
      trace: [{ text: `Relative speed = ${s1} + ${s2} = ${relSpeed} km/h.` }, { text: `Time = Distance / Relative Speed = ${d} / ${relSpeed} = ${t} hours.` }],
      explanation: `Relative speed (towards each other) = ${s1} + ${s2} = ${relSpeed} km/h. Time = ${d} ÷ ${relSpeed} = ${t} hours.`,
      shortcut: `Meeting time = D/(S₁ + S₂) = ${d}/(${s1} + ${s2}) = ${t} hours.`,
      alternative: `In 1 hour they cover ${relSpeed} km together. To cover ${d} km, they need ${d}/${relSpeed} = ${t} hours.`,
      a11y: `Relative speed: ${d} km apart, ${s1} and ${s2} km/h towards each other. Find meeting time.`,
    };
  }

  if (type === "train") {
    const len = rng.pick([100, 120, 150, 200, 240]);
    const s = rng.pick([30, 36, 45, 54, 60]);
    const s_ms = Math.round(s * 5 / 18);
    const plat = rng.pick([200, 250, 300, 400]);
    const total = len + plat;
    const t = Math.round(total / s_ms);
    return {
      params: { type, len, s, plat, total, t },
      prompt: `A ${len}m long train passes a ${plat}m long platform at ${s} km/h. How long does it take?`,
      answer: t,
      distractorCandidates: [
        { value: Math.round(len / s_ms), misconception: "Used only the train's length, ignoring the platform" },
        { value: Math.round(plat / s_ms), misconception: "Used only the platform's length" },
        { value: Math.round(total / (s_ms + 5)), misconception: "Used wrong speed conversion" },
        { value: Math.round(total / s * 18 / 5), misconception: "Inverted the km/h to m/s conversion" },
      ],
      trace: [{ text: `Speed in m/s = ${s} × 5/18 = ${s_ms} m/s.` }, { text: `Total distance = train + platform = ${len} + ${plat} = ${total}m.` }, { text: `Time = ${total} / ${s_ms} = ${t} seconds.` }],
      explanation: `Speed = ${s} × 5/18 = ${s_ms} m/s. Total distance = ${len} + ${plat} = ${total}m. Time = ${total} ÷ ${s_ms} = ${t} seconds.`,
      shortcut: `T = (L_train + L_platform) / (S × 5/18) = ${total} / (${s} × 5/18) = ${t}s.`,
      alternative: `Convert speed to m/s (×5/18), then time = total distance / speed = ${total}/${s_ms} = ${t}s.`,
      a11y: `Train platform: ${len}m train at ${s} km/h passes ${plat}m platform. Find time.`,
    };
  }

  if (type === "boat") {
    const v = rng.pick([5, 6, 8, 10]);
    const c = rng.pick([1, 1.5, 2, 2.5, 3]);
    const d = rng.pick([20, 24, 30, 36, 40]);
    const downS = v + c;
    const upS = v - c;
    const tDown = Math.round(d / downS);
    const tUp = Math.round(d / upS);
    const totalT = tDown + tUp;
    return {
      params: { type, v, c, d, downS, upS, tDown, tUp, totalT },
      prompt: `A boat's speed in still water is ${v} km/h and the stream speed is ${c} km/h. How long will it take to go ${d} km downstream and return?`,
      answer: totalT,
      distractorCandidates: [
        { value: Math.round(2 * d / v), misconception: "Used still water speed instead of accounting for stream" },
        { value: tDown, misconception: "Gave only downstream time" },
        { value: tUp, misconception: "Gave only upstream time" },
        { value: Math.round(d / v * 2), misconception: "Double the still water time" },
      ],
      trace: [{ text: `Downstream speed = ${v} + ${c} = ${downS} km/h. Time down = ${d}/${downS} = ${tDown}h.` }, { text: `Upstream speed = ${v} − ${c} = ${upS} km/h. Time up = ${d}/${upS} = ${tUp}h.` }, { text: `Total time = ${tDown} + ${tUp} = ${totalT} hours.` }],
      explanation: `Downstream: ${d} ÷ (${v} + ${c}) = ${tDown}h. Upstream: ${d} ÷ (${v} − ${c}) = ${tUp}h. Total = ${tDown} + ${tUp} = ${totalT}h.`,
      shortcut: `Total time = D/(V + C) + D/(V − C) = ${d}/${downS} + ${d}/${upS} = ${totalT}h.`,
      alternative: `Find downstream and upstream speeds separately, then time = distance/speed for each leg and add.`,
      a11y: `Boat stream: still water ${v} km/h, stream ${c} km/h, distance ${d} km. Find total time down and back.`,
    };
  }

  return buildSDProblem(rng);
}

export const speedDistGenerator: Generator = {
  id: "v.arithmetic.speed_dist",
  topic: "Arithmetic Reasoning",
  subtopic: "Speed, Distance & Time",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildSDProblem(rng);
    const distractors = numericDistractors(rng, problem.answer, 3, problem.distractorCandidates, { positiveOnly: true });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(problem.answer) }, distractors);
    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: problem.params.type === "basic_speed" || problem.params.type === "basic_dist" || problem.params.type === "basic_time" ? "EASY" : "MEDIUM",
      estimatedTimeSec: 60, learningObjective: "Apply speed-distance-time relationships in various scenarios including relative motion and train/boat problems.",
      prompt: problem.prompt, options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation, shortcut: problem.shortcut, alternativeMethod: problem.alternative,
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "", diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { type: string };
    if (p.type === "basic_speed" || p.type === "basic_dist" || p.type === "basic_time") return -0.4;
    if (p.type === "relative") return 0.3;
    return 0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { type: string };
      return `arithmetic:speed_dist:type=${p.type}`;
    },
    historySize: 200, maxRetries: 10, similarityThreshold: 1.0,
  },
};

registerGenerator(speedDistGenerator);
