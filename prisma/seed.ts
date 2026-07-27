/**
 * Seed script — idempotent. Safe to run multiple times.
 *   npm run db:seed
 *
 * Creates: the 7 subjects, a set of starter achievements, and two demo
 * accounts (one admin, one student).
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SUBJECTS = [
  { name: "Reasoning", slug: "reasoning", icon: "Brain", color: "#6366f1", description: "Verbal, non-verbal & logical reasoning." },
  { name: "Polity", slug: "polity", icon: "Landmark", color: "#0ea5e9", description: "Indian Constitution, governance & rights." },
  { name: "History", slug: "history", icon: "ScrollText", color: "#f59e0b", description: "Ancient, medieval & modern Indian history." },
  { name: "English Comprehension", slug: "english-comprehension", icon: "BookOpenText", color: "#10b981", description: "Grammar, vocabulary & comprehension." },
  { name: "GK & GS", slug: "gk-gs", icon: "Globe2", color: "#8b5cf6", description: "General knowledge & general science." },
  { name: "Current Affairs", slug: "current-affairs", icon: "Newspaper", color: "#ef4444", description: "National & international current events." },
  { name: "Mathematics", slug: "mathematics", icon: "Calculator", color: "#ec4899", description: "Quantitative aptitude & arithmetic." },
];

const ACHIEVEMENTS = [
  { code: "FIRST_QUIZ", name: "First Steps", description: "Complete your first quiz.", icon: "Rocket", category: "QUIZ", xpReward: 50, criteria: { metric: "quizzesCompleted", gte: 1 } },
  { code: "QUIZ_10", name: "Quiz Enthusiast", description: "Complete 10 quizzes.", icon: "Trophy", category: "QUIZ", xpReward: 150, criteria: { metric: "quizzesCompleted", gte: 10 } },
  { code: "PERFECT_SCORE", name: "Flawless", description: "Score 100% on a quiz.", icon: "Star", category: "QUIZ", xpReward: 200, criteria: { metric: "perfectScores", gte: 1 } },
  { code: "STREAK_3", name: "Warming Up", description: "Maintain a 3-day study streak.", icon: "Flame", category: "STREAK", xpReward: 75, criteria: { metric: "streak", gte: 3 } },
  { code: "STREAK_7", name: "On Fire", description: "Maintain a 7-day study streak.", icon: "Flame", category: "STREAK", xpReward: 150, criteria: { metric: "streak", gte: 7 } },
  { code: "STREAK_30", name: "Unstoppable", description: "Maintain a 30-day study streak.", icon: "Flame", category: "STREAK", xpReward: 500, criteria: { metric: "streak", gte: 30 } },
  { code: "WORDS_50", name: "Word Collector", description: "Learn 50 vocabulary words.", icon: "BookMarked", category: "VOCAB", xpReward: 100, criteria: { metric: "wordsLearned", gte: 50 } },
  { code: "WORDS_100", name: "Lexicon Master", description: "Learn 100 vocabulary words.", icon: "BookMarked", category: "VOCAB", xpReward: 250, criteria: { metric: "wordsLearned", gte: 100 } },
  { code: "STUDY_10H", name: "Dedicated", description: "Study for a total of 10 hours.", icon: "Clock", category: "STUDY", xpReward: 200, criteria: { metric: "studyHours", gte: 10 } },
  { code: "NOTES_FIRST", name: "Note Taker", description: "Upload your first note.", icon: "FileText", category: "GENERAL", xpReward: 50, criteria: { metric: "notesUploaded", gte: 1 } },
];

async function main() {
  console.log("Seeding subjects...");
  for (let i = 0; i < SUBJECTS.length; i++) {
    const s = SUBJECTS[i];
    await prisma.subject.upsert({
      where: { slug: s.slug },
      update: { name: s.name, icon: s.icon, color: s.color, description: s.description, order: i },
      create: { ...s, order: i },
    });
  }

  console.log("Seeding achievements...");
  for (const a of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { code: a.code },
      update: { name: a.name, description: a.description, icon: a.icon, category: a.category, xpReward: a.xpReward, criteria: a.criteria },
      create: a,
    });
  }

  console.log("Seeding demo accounts...");
  const adminPassword = await bcrypt.hash("Admin@123", 10);
  const studentPassword = await bcrypt.hash("Student@123", 10);

  await prisma.user.upsert({
    where: { email: "admin@exammaster.ai" },
    update: { role: "ADMIN" },
    create: {
      email: "admin@exammaster.ai",
      name: "Admin",
      role: "ADMIN",
      hashedPassword: adminPassword,
      targetExam: "SSC CGL",
      languagePreference: "en",
    },
  });

  await prisma.user.upsert({
    where: { email: "student@exammaster.ai" },
    update: {},
    create: {
      email: "student@exammaster.ai",
      name: "Demo Student",
      role: "USER",
      hashedPassword: studentPassword,
      targetExam: "RRB NTPC",
      languagePreference: "en",
      xp: 120,
      level: 2,
      currentStreak: 3,
      longestStreak: 5,
    },
  });

  console.log("✅ Seed complete.");
  console.log("   Admin:   admin@exammaster.ai / Admin@123");
  console.log("   Student: student@exammaster.ai / Student@123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
