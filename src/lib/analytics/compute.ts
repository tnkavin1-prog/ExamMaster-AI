import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { startOfDay } from "@/lib/gamification/xp";

export interface AnalyticsData {
  overall: {
    totalQuizzes: number;
    totalQuestions: number;
    overallAccuracy: number;
    totalWords: number;
    masteredWords: number;
    studyMinutes: number;
    currentStreak: number;
    longestStreak: number;
  };
  daily: { date: string; accuracy: number; questions: number; minutes: number }[];
  subjects: { subject: string; accuracy: number; questions: number; color: string }[];
  vocabGrowth: { date: string; words: number }[];
  weakAreas: { subject: string; accuracy: number }[];
  strongAreas: { subject: string; accuracy: number }[];
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export const computeAnalytics = cache(async function computeAnalytics(userId: string): Promise<AnalyticsData> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currentStreak: true, longestStreak: true },
  });

  const [attempts, words, subjects, dailyStats] = await Promise.all([
    prisma.quizAttempt.findMany({
      where: { userId, completedAt: { not: null } },
      select: {
        totalQuestions: true,
        correctCount: true,
        completedAt: true,
        quiz: { select: { subjectId: true } },
      },
      orderBy: { completedAt: "asc" },
    }),
    prisma.vocabularyWord.findMany({
      where: { userId },
      select: { repetitions: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.subject.findMany({
      where: { isActive: true },
      select: { id: true, name: true, color: true },
      orderBy: { order: "asc" },
    }),
    prisma.dailyStat.findMany({
      where: { userId },
      select: { date: true, questionsAnswered: true, correctAnswers: true, studySeconds: true },
      orderBy: { date: "asc" },
      take: 30,
    }),
  ]);

  // Overall
  const totalQuestions = attempts.reduce((s, a) => s + a.totalQuestions, 0);
  const totalCorrect = attempts.reduce((s, a) => s + a.correctCount, 0);
  const overallAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
  const masteredWords = words.filter((w) => w.repetitions >= 3).length;
  const studySeconds = dailyStats.reduce((s, d) => s + d.studySeconds, 0);

  // Daily series from DailyStat
  const daily = dailyStats.map((d) => ({
    date: fmtDate(d.date),
    accuracy: d.questionsAnswered > 0 ? Math.round((d.correctAnswers / d.questionsAnswered) * 100) : 0,
    questions: d.questionsAnswered,
    minutes: Math.round(d.studySeconds / 60),
  }));

  // Subject performance
  const subjMap = new Map<string, { correct: number; total: number; color: string; name: string }>();
  for (const s of subjects) subjMap.set(s.id, { correct: 0, total: 0, color: s.color ?? "#6366f1", name: s.name });
  for (const a of attempts) {
    if (!a.quiz?.subjectId) continue;
    const entry = subjMap.get(a.quiz.subjectId);
    if (!entry) continue;
    entry.correct += a.correctCount;
    entry.total += a.totalQuestions;
  }
  const subjectsArr = [...subjMap.values()]
    .filter((e) => e.total > 0)
    .map((e) => ({
      subject: e.name,
      accuracy: Math.round((e.correct / e.total) * 100),
      questions: e.total,
      color: e.color,
    }));

  // Vocab growth (cumulative)
  const growthMap = new Map<string, number>();
  let cumulative = 0;
  for (const w of words) {
    cumulative++;
    growthMap.set(fmtDate(startOfDay(w.createdAt)), cumulative);
  }
  const vocabGrowth = [...growthMap.entries()].map(([date, count]) => ({ date, words: count }));

  // Weak / strong areas
  const ranked = [...subjectsArr].sort((a, b) => a.accuracy - b.accuracy);
  const weakAreas = ranked.slice(0, 3).map((s) => ({ subject: s.subject, accuracy: s.accuracy }));
  const strongAreas = [...ranked].reverse().slice(0, 3).map((s) => ({ subject: s.subject, accuracy: s.accuracy }));

  return {
    overall: {
      totalQuizzes: attempts.length,
      totalQuestions,
      overallAccuracy: Math.round(overallAccuracy),
      totalWords: words.length,
      masteredWords,
      studyMinutes: Math.round(studySeconds / 60),
      currentStreak: user?.currentStreak ?? 0,
      longestStreak: user?.longestStreak ?? 0,
    },
    daily,
    subjects: subjectsArr,
    vocabGrowth,
    weakAreas,
    strongAreas,
  };
});
