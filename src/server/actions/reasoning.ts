"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { awardProgress } from "@/lib/gamification/xp";
import "@/reasoning/engine/generators"; // register all generators (server side)
import { grade } from "@/reasoning/engine/generate";
import { updateAbility, masteryPercent } from "@/reasoning/engine/adaptive";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

const recordSchema = z.object({
  generatorId: z.string().min(1),
  seed: z.number().int(),
  selectedId: z.string().nullable(),
  timeMs: z.number().int().min(0).max(1000 * 60 * 30).default(0),
});

export interface TopicAbility {
  topic: string;
  theta: number;
  mastery: number; // 0-100
  attempts: number;
  correct: number;
  accuracy: number; // 0-100
}

export interface ReasoningProfile {
  abilities: TopicAbility[];
  totalAttempts: number;
  totalCorrect: number;
  todayCount: number;
  currentStreak: number;
  weakestTopics: string[]; // up to 3, by lowest mastery (min attempts)
}

/** XP per question: small base + bonus for correct + difficulty bonus. */
function xpFor(correct: boolean, difficultyB: number): number {
  const base = 2;
  const correctBonus = correct ? 6 : 0;
  const diffBonus = correct ? Math.max(0, Math.round(difficultyB + 2)) : 0;
  return base + correctBonus + diffBonus;
}

/**
 * Record one answered reasoning question. The correctness, topic, and difficulty
 * are ALL re-derived from the seed on the server — the client's claims are never
 * trusted. Updates the per-topic ability estimate and rolls up XP/streak/daily.
 */
export async function recordReasoningAttempt(
  input: unknown,
): Promise<ActionResult<{ correct: boolean; correctOptionId: string; theta: number; mastery: number; xpEarned: number }>> {
  const user = await requireUser();
  const parsed = recordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { generatorId, seed, selectedId, timeMs } = parsed.data;

  // Authoritative grading + metadata from the seed.
  let result;
  try {
    result = await grade(generatorId, seed, selectedId);
  } catch {
    return { ok: false, error: "Unknown or invalid question." };
  }
  const inst = result.instance;
  const correct = result.correct;
  const topic = inst.topic;
  const b = inst.difficulty;

  // Update per-topic ability (read current → Elo step → write).
  const existing = await prisma.reasoningAbility.findUnique({
    where: { userId_topic: { userId: user.id, topic } },
  });
  const prevTheta = existing?.theta ?? 0;
  const prevAttempts = existing?.attempts ?? 0;
  const newTheta = updateAbility(prevTheta, b, correct, prevAttempts);

  await prisma.$transaction([
    prisma.reasoningAbility.upsert({
      where: { userId_topic: { userId: user.id, topic } },
      update: {
        theta: newTheta,
        attempts: { increment: 1 },
        correct: { increment: correct ? 1 : 0 },
        lastSeen: new Date(),
      },
      create: {
        userId: user.id,
        topic,
        theta: newTheta,
        attempts: 1,
        correct: correct ? 1 : 0,
      },
    }),
    prisma.reasoningAttempt.create({
      data: {
        userId: user.id,
        generatorId,
        seed,
        topic,
        level: inst.level,
        difficultyB: b,
        selectedId,
        correctId: result.correctOptionId,
        isCorrect: correct,
        timeMs,
      },
    }),
  ]);

  const xpEarned = xpFor(correct, b);
  await awardProgress({
    userId: user.id,
    xp: xpEarned,
    questionsAnswered: 1,
    correctAnswers: correct ? 1 : 0,
    studySeconds: Math.round(timeMs / 1000),
  });

  return {
    ok: true,
    data: {
      correct,
      correctOptionId: result.correctOptionId,
      theta: newTheta,
      mastery: masteryPercent(newTheta),
      xpEarned,
    },
  };
}

/** Fetch the user's reasoning profile for the dashboard (abilities, streak, weak areas). */
export async function getReasoningProfile(): Promise<ActionResult<ReasoningProfile>> {
  const user = await requireUser();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [abilities, dbUser, todayCount] = await Promise.all([
    prisma.reasoningAbility.findMany({ where: { userId: user.id }, orderBy: { theta: "asc" } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { currentStreak: true } }),
    prisma.reasoningAttempt.count({ where: { userId: user.id, createdAt: { gte: startOfToday } } }),
  ]);

  const mapped: TopicAbility[] = abilities.map((a) => ({
    topic: a.topic,
    theta: a.theta,
    mastery: masteryPercent(a.theta),
    attempts: a.attempts,
    correct: a.correct,
    accuracy: a.attempts ? Math.round((a.correct / a.attempts) * 100) : 0,
  }));

  const totalAttempts = mapped.reduce((s, a) => s + a.attempts, 0);
  const totalCorrect = mapped.reduce((s, a) => s + a.correct, 0);

  // Weakest = lowest mastery among topics with at least 3 attempts.
  const weakestTopics = mapped
    .filter((a) => a.attempts >= 3)
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 3)
    .map((a) => a.topic);

  return {
    ok: true,
    data: {
      abilities: mapped,
      totalAttempts,
      totalCorrect,
      todayCount,
      currentStreak: dbUser?.currentStreak ?? 0,
      weakestTopics,
    },
  };
}
