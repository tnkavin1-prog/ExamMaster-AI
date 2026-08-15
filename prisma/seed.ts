/**
 * Seed script — idempotent. Safe to run multiple times.
 *
 * Creates: the 7 subjects, achievements, demo accounts, and a starter exam.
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

const CPRI_QUESTIONS = [
  {
    text: "Which of the following best defines Artificial Intelligence?",
    subject: "Computer Science",
    topic: "AI Basics",
    difficulty: "EASY",
    correctOptionIndex: 2,
    explanation: "AI is the simulation of human intelligence by machines, especially computer systems.",
    options: [
      "A branch of biology dealing with living organisms",
      "The study of human brain anatomy",
      "Simulation of human intelligence by machines",
      "A programming language for databases",
    ],
  },
  {
    text: "What does RAM stand for in computer terminology?",
    subject: "Computer Science",
    topic: "Hardware",
    difficulty: "EASY",
    correctOptionIndex: 0,
    explanation: "RAM (Random Access Memory) is volatile memory used to store data currently in use.",
    options: [
      "Random Access Memory",
      "Read Access Memory",
      "Rapid Access Module",
      "Random Allocation Memory",
    ],
  },
  {
    text: "Which Indian article deals with the Right to Equality?",
    subject: "Polity",
    topic: "Fundamental Rights",
    difficulty: "MEDIUM",
    correctOptionIndex: 1,
    explanation: "Articles 14-18 of the Indian Constitution deal with the Right to Equality.",
    options: [
      "Article 19",
      "Articles 14-18",
      "Article 21",
      "Article 32",
    ],
  },
  {
    text: "The Battle of Plassey was fought in which year?",
    subject: "History",
    topic: "Modern India",
    difficulty: "MEDIUM",
    correctOptionIndex: 2,
    explanation: "The Battle of Plassey was fought in 1757 between the British East India Company and the Nawab of Bengal.",
    options: [
      "1764",
      "1857",
      "1757",
      "1855",
    ],
  },
  {
    text: "What is the SI unit of force?",
    subject: "Physics",
    topic: "Units and Measurements",
    difficulty: "EASY",
    correctOptionIndex: 0,
    explanation: "The SI unit of force is Newton (N), named after Sir Isaac Newton.",
    options: [
      "Newton",
      "Joule",
      "Pascal",
      "Watt",
    ],
  },
  {
    text: "Which planet is known as the Red Planet?",
    subject: "Geography",
    topic: "Solar System",
    difficulty: "EASY",
    correctOptionIndex: 3,
    explanation: "Mars is called the Red Planet due to iron oxide on its surface.",
    options: [
      "Venus",
      "Jupiter",
      "Saturn",
      "Mars",
    ],
  },
  {
    text: "Find the missing number: 2, 6, 12, 20, ?",
    subject: "Reasoning",
    topic: "Number Series",
    difficulty: "MEDIUM",
    correctOptionIndex: 1,
    explanation: "Pattern: n(n+1) → 1×2=2, 2×3=6, 3×4=12, 4×5=20, 5×6=30",
    options: [
      "28",
      "30",
      "32",
      "36",
    ],
  },
  {
    text: "Choose the synonym of 'Benevolent':",
    subject: "English",
    topic: "Vocabulary",
    difficulty: "MEDIUM",
    correctOptionIndex: 2,
    explanation: "Benevolent means kind, generous, and helpful — similar to charitable.",
    options: [
      "Cruel",
      "Hostile",
      "Charitable",
      "Selfish",
    ],
  },
  {
    text: "Which gas is most abundant in the Earth's atmosphere?",
    subject: "Science",
    topic: "Environment",
    difficulty: "EASY",
    correctOptionIndex: 1,
    explanation: "Nitrogen makes up about 78% of Earth's atmosphere.",
    options: [
      "Oxygen",
      "Nitrogen",
      "Carbon Dioxide",
      "Argon",
    ],
  },
  {
    text: "If A = 1, B = 2, ... what does ABACUS represent numerically?",
    subject: "Reasoning",
    topic: "Coding-Decoding",
    difficulty: "HARD",
    correctOptionIndex: 0,
    explanation: "A=1, B=2, A=1, C=3, U=21, S=19 → 1,2,1,3,21,19",
    options: [
      "1,2,1,3,21,19",
      "1,2,3,1,21,19",
      "1,2,1,3,19,21",
      "2,1,1,3,21,19",
    ],
  },
  {
    text: "Who is known as the Father of the Indian Constitution?",
    subject: "Polity",
    topic: "Constitutional History",
    difficulty: "EASY",
    correctOptionIndex: 2,
    explanation: "Dr. B.R. Ambedkar is regarded as the Father of the Indian Constitution.",
    options: [
      "Mahatma Gandhi",
      "Jawaharlal Nehru",
      "Dr. B.R. Ambedkar",
      "Sardar Vallabhbhai Patel",
    ],
  },
  {
    text: "What is the chemical formula of baking soda?",
    subject: "Science",
    topic: "Chemistry",
    difficulty: "MEDIUM",
    correctOptionIndex: 3,
    explanation: "Baking soda is Sodium Bicarbonate — NaHCO₃.",
    options: [
      "NaCl",
      "NaOH",
      "Na₂CO₃",
      "NaHCO₃",
    ],
  },
  {
    text: "Which of the following is a prime number?",
    subject: "Mathematics",
    topic: "Number System",
    difficulty: "EASY",
    correctOptionIndex: 1,
    explanation: "57 = 3 × 19, 91 = 7 × 13, 93 = 3 × 31. Only 53 is prime.",
    options: [
      "57",
      "53",
      "91",
      "93",
    ],
  },
  {
    text: "A is twice as old as B. If A is 40 years old, how old is B?",
    subject: "Mathematics",
    topic: "Age Problems",
    difficulty: "EASY",
    correctOptionIndex: 2,
    explanation: "A = 2B → 40 = 2B → B = 20 years.",
    options: [
      "30",
      "25",
      "20",
      "15",
    ],
  },
  {
    text: "Which Mughal emperor built the Taj Mahal?",
    subject: "History",
    topic: "Mughal Era",
    difficulty: "EASY",
    correctOptionIndex: 0,
    explanation: "Shah Jahan built the Taj Mahal in memory of his wife Mumtaz Mahal.",
    options: [
      "Shah Jahan",
      "Akbar",
      "Aurangzeb",
      "Jahangir",
    ],
  },
  {
    text: "Choose the antonym of 'Ephemeral':",
    subject: "English",
    topic: "Vocabulary",
    difficulty: "HARD",
    correctOptionIndex: 3,
    explanation: "Ephemeral means short-lived; permanent is its opposite.",
    options: [
      "Transient",
      "Fleeting",
      "Momentary",
      "Permanent",
    ],
  },
  {
    text: "Which vitamin is produced in the human body when exposed to sunlight?",
    subject: "Science",
    topic: "Biology",
    difficulty: "EASY",
    correctOptionIndex: 1,
    explanation: "Vitamin D is synthesized in the skin upon exposure to UVB radiation from sunlight.",
    options: [
      "Vitamin A",
      "Vitamin D",
      "Vitamin C",
      "Vitamin K",
    ],
  },
  {
    text: "In a certain code, COMPUTER is written as DNPQVUFS. How is MACHINE written?",
    subject: "Reasoning",
    topic: "Coding-Decoding",
    difficulty: "HARD",
    correctOptionIndex: 0,
    explanation: "Each letter is shifted +1: M→N, A→B, C→D, H→I, I→J, N→O, E→F",
    options: [
      "NBHJOF",
      "NBHJOD",
      "NBDJOF",
      "MBHJOF",
    ],
  },
  {
    text: "The Preamble of the Indian Constitution begins with which words?",
    subject: "Polity",
    topic: "Constitution",
    difficulty: "MEDIUM",
    correctOptionIndex: 2,
    explanation: "The Preamble begins with 'We, the people of India'.",
    options: [
      "We, the citizens of India",
      "We, the Republic of India",
      "We, the people of India",
      "We, the sovereign people",
    ],
  },
  {
    text: "A train 120m long passes a pole in 12 seconds. What is its speed in km/h?",
    subject: "Mathematics",
    topic: "Speed and Distance",
    difficulty: "MEDIUM",
    correctOptionIndex: 1,
    explanation: "Speed = 120/12 = 10 m/s = 10 × 18/5 = 36 km/h",
    options: [
      "30 km/h",
      "36 km/h",
      "40 km/h",
      "45 km/h",
    ],
  },
  {
    text: "Who wrote the national anthem of India?",
    subject: "History",
    topic: "National Symbols",
    difficulty: "EASY",
    correctOptionIndex: 0,
    explanation: "Rabindranath Tagore wrote 'Jana Gana Mana', the Indian national anthem.",
    options: [
      "Rabindranath Tagore",
      "Bankim Chandra Chatterjee",
      "Sarojini Naidu",
      "Muhammad Iqbal",
    ],
  },
  {
    text: "What is the boiling point of water at sea level?",
    subject: "Science",
    topic: "Physics",
    difficulty: "EASY",
    correctOptionIndex: 2,
    explanation: "Water boils at 100°C (212°F) at standard atmospheric pressure at sea level.",
    options: [
      "90°C",
      "95°C",
      "100°C",
      "105°C",
    ],
  },
  {
    text: "Find the odd one out: 121, 144, 169, __(196)__, 225",
    subject: "Reasoning",
    topic: "Number Series",
    difficulty: "MEDIUM",
    correctOptionIndex: 3,
    explanation: "All are perfect squares: 11², 12², 13², 14², 15². The missing one is 196.",
    options: [
      "121",
      "144",
      "169",
      "196",
    ],
  },
  {
    text: "What is the passive voice of: 'She writes a letter.'?",
    subject: "English",
    topic: "Grammar",
    difficulty: "MEDIUM",
    correctOptionIndex: 1,
    explanation: "Active: She writes a letter. → Passive: A letter is written by her.",
    options: [
      "A letter was written by her",
      "A letter is written by her",
      "A letter has been written by her",
      "A letter is being written by her",
    ],
  },
  {
    text: "Which planet has the most moons in the solar system?",
    subject: "Science",
    topic: "Astronomy",
    difficulty: "MEDIUM",
    correctOptionIndex: 0,
    explanation: "Saturn has the most confirmed moons (146+), surpassing Jupiter.",
    options: [
      "Saturn",
      "Jupiter",
      "Neptune",
      "Uranus",
    ],
  },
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
    where: { email: "admin@examverse.com" },
    update: { role: "ADMIN" },
    create: {
      email: "admin@examverse.com",
      name: "Admin",
      role: "ADMIN",
      hashedPassword: adminPassword,
      targetExam: "SSC CGL",
      languagePreference: "en",
    },
  });

  await prisma.user.upsert({
    where: { email: "student@examverse.com" },
    update: {},
    create: {
      email: "student@examverse.com",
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

  await prisma.user.upsert({
    where: { email: "demo@examverse.com" },
    update: {},
    create: {
      email: "demo@examverse.com",
      name: "Demo User",
      role: "ADMIN",
      hashedPassword: await bcrypt.hash("demo1234", 10),
      targetExam: "SSC CGL",
      languagePreference: "en",
    },
  });

  console.log("Seeding CPRI Mock Test exam...");
  const existingExam = await prisma.exam.findFirst({ where: { slug: "cpri-mock-test-1" } });
  if (!existingExam) {
    const exam = await prisma.exam.create({
      data: {
        slug: "cpri-mock-test-1",
        title: "CPRI Assistant Grade 2 — Mock Test 1",
        description: "Full-length mock exam with 25 questions across multiple subjects.",
        durationMinutes: 45,
        totalMarks: 25,
        marksPerCorrect: 1,
        negativePerWrong: 0.25,
        instructions: "Answer all questions. Each correct answer carries 1 mark. Each wrong answer carries -0.25 marks.",
        questions: {
          create: CPRI_QUESTIONS.map((q, i) => ({
            subject: q.subject,
            topic: q.topic,
            difficulty: q.difficulty,
            text: q.text,
            correctOptionIndex: q.correctOptionIndex,
            explanation: q.explanation,
            order: i + 1,
            options: {
              create: q.options.map((opt, oi) => ({ text: opt, order: oi })),
            },
          })),
        },
      },
    });
    console.log(`  Created exam: ${exam.title} (${CPRI_QUESTIONS.length} questions)`);
  }

  console.log("✅ Seed complete.");
  console.log("   Admin:    admin@examverse.com / Admin@123");
  console.log("   Student:  student@examverse.com / Student@123");
  console.log("   Demo:     demo@examverse.com / demo1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
