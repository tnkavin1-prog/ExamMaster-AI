// ============================================================================
// CPRI General Awareness & SSC CGL/CHSL High-Yield Bank Generator & Seeder
// Generates and inserts authentic exam-pattern MCQs across all 18 GA Modules
// ============================================================================

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const HIGH_YIELD_QUESTIONS = [
  // --- POLITY (M4) ---
  {
    moduleCode: "M4",
    kpTitle: "Fundamental Rights",
    text: "Which Fundamental Right was deleted by the 44th Constitutional Amendment Act, 1978?",
    options: ["Right to Equality", "Right to Property", "Right against Exploitation", "Right to Freedom of Religion"],
    correctOptionIndex: 1,
    explanation: "The Right to Property was removed from Fundamental Rights (Article 31) by the 44th Amendment Act, 1978 and made a Legal Right under Article 300A.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    kpTitle: "Constitution of India",
    text: "Under which Article of the Indian Constitution can the President declare a National Emergency?",
    options: ["Article 352", "Article 356", "Article 360", "Article 370"],
    correctOptionIndex: 0,
    explanation: "Article 352 deals with National Emergency (War, External Aggression, Armed Rebellion). Article 356 is President's Rule and Article 360 is Financial Emergency.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    kpTitle: "Preamble and Schedules",
    text: "Which Constitutional Amendment added the words 'Socialist', 'Secular', and 'Integrity' to the Preamble?",
    options: ["42nd Amendment (1976)", "44th Amendment (1978)", "73rd Amendment (1992)", "86th Amendment (2002)"],
    correctOptionIndex: 0,
    explanation: "The 42nd Constitutional Amendment Act 1976 (known as the Mini-Constitution) added the terms Socialist, Secular, and Integrity to the Preamble.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    kpTitle: "Parliament",
    text: "Who presides over a joint sitting of both Houses of Parliament in India?",
    options: ["President of India", "Vice-President of India", "Speaker of Lok Sabha", "Prime Minister"],
    correctOptionIndex: 2,
    explanation: "A joint sitting is summoned by the President under Article 108, but it is presided over by the Speaker of the Lok Sabha.",
    difficulty: "MEDIUM",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    kpTitle: "Fundamental Duties",
    text: "Fundamental Duties were incorporated into the Constitution of India on the recommendation of which committee?",
    options: ["Sarkaria Commission", "Swaran Singh Committee", "Verma Committee", "Kothari Commission"],
    correctOptionIndex: 1,
    explanation: "The Swaran Singh Committee recommended Fundamental Duties, incorporated in Part IVA (Article 51A) by the 42nd Amendment Act 1976.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- INDIAN HISTORY (M1) ---
  {
    moduleCode: "M1",
    kpTitle: "Buddhism & Jainism",
    text: "Where did Gautam Buddha attain enlightenment (Nirvana)?",
    options: ["Sarnath", "Bodh Gaya", "Kushinagar", "Lumbini"],
    correctOptionIndex: 1,
    explanation: "Buddha attained Enlightenment at Bodh Gaya under the Bodhi tree. He gave his first sermon at Sarnath (Dharmachakrapravartana) and passed away at Kushinagar.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M1",
    kpTitle: "Modern Freedom Struggle",
    text: "In which year was the Non-Cooperation Movement launched by Mahatma Gandhi?",
    options: ["1919", "1920", "1930", "1942"],
    correctOptionIndex: 1,
    explanation: "The Non-Cooperation Movement was launched in 1920 and called off in 1922 after the Chauri Chaura incident.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M1",
    kpTitle: "Mughal Empire",
    text: "The Battle of Khanwa (1527) was fought between Babur and which ruler?",
    options: ["Ibrahim Lodi", "Rana Sanga", "Medini Rai", "Mahmud Lodi"],
    correctOptionIndex: 1,
    explanation: "The Battle of Khanwa was fought between Mughal Emperor Babur and Rajput King Rana Sanga of Mewar in 1527.",
    difficulty: "MEDIUM",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 4,
  },

  // --- GEOGRAPHY (M2 & M3) ---
  {
    moduleCode: "M2",
    kpTitle: "Drainage System",
    text: "Which river is known as the 'Dakshin Ganga' (Ganga of the South)?",
    options: ["Krishna", "Godavari", "Cauvery", "Mahanadi"],
    correctOptionIndex: 1,
    explanation: "Godavari is the longest peninsular river in India (1465 km) and is widely called 'Dakshin Ganga' or 'Vriddha Ganga'.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M2",
    kpTitle: "Physiography of India",
    text: "Which mountain pass connects Srinagar to Leh?",
    options: ["Zoji La", "Nathu La", "Rohtang Pass", "Shipki La"],
    correctOptionIndex: 0,
    explanation: "Zoji La connects Srinagar with Leh in Ladakh. Nathu La is in Sikkim connecting India with Tibet.",
    difficulty: "MEDIUM",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 4,
  },

  // --- BIOLOGY & GENERAL SCIENCE (M8) ---
  {
    moduleCode: "M8",
    kpTitle: "Vitamins and Diseases",
    text: "Deficiency of Vitamin C leads to which of the following diseases?",
    options: ["Rickets", "Night Blindness", "Scurvy", "Beri-beri"],
    correctOptionIndex: 2,
    explanation: "Vitamin C (Ascorbic acid) deficiency causes Scurvy (bleeding gums). Vitamin A deficiency causes Night Blindness; Vitamin D causes Rickets; Vitamin B1 causes Beri-beri.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M8",
    kpTitle: "Human Body Systems",
    text: "Which organelle is known as the 'Powerhouse of the Cell'?",
    options: ["Ribosome", "Mitochondria", "Golgi Apparatus", "Lysosome"],
    correctOptionIndex: 1,
    explanation: "Mitochondria generate most of the chemical energy needed by the cell (ATP) and are known as the Powerhouse of the Cell.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- PHYSICS (M6) ---
  {
    moduleCode: "M6",
    kpTitle: "Units and Measurements",
    text: "What is the SI unit of Electric Current?",
    options: ["Volt", "Ampere", "Ohm", "Watt"],
    correctOptionIndex: 1,
    explanation: "Ampere (A) is the base SI unit of electric current. Volt measures potential difference, Ohm measures resistance, and Watt measures power.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- CHEMISTRY (M7) ---
  {
    moduleCode: "M7",
    kpTitle: "Everyday Chemistry",
    text: "What is the chemical name of Baking Soda?",
    options: ["Sodium Carbonate", "Sodium Hydrogen Carbonate (Bicarbonate)", "Calcium Oxychloride", "Sodium Hydroxide"],
    correctOptionIndex: 1,
    explanation: "Baking soda is Sodium Bicarbonate (NaHCO3). Washing soda is Sodium Carbonate (Na2CO3.10H2O). Bleaching powder is Calcium Oxychloride (CaOCl2).",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- STATIC GK & ART/CULTURE (M10, M16) ---
  {
    moduleCode: "M10",
    kpTitle: "Classical Dances",
    text: "Sattriya is a classical dance form originating from which Indian state?",
    options: ["Assam", "Kerala", "Odisha", "Manipur"],
    correctOptionIndex: 0,
    explanation: "Sattriya is a classical dance from Assam introduced by the Vaishnavite saint Sankaradeva in the 15th century.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M16",
    kpTitle: "First in India",
    text: "Who was the first Chief Election Commissioner of India?",
    options: ["Sukumar Sen", "T. N. Seshan", "K. V. K. Sundaram", "Nagendra Singh"],
    correctOptionIndex: 0,
    explanation: "Sukumar Sen was India's first Chief Election Commissioner serving from 1950 to 1958.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- CPRI & POWER SECTOR (M18) ---
  {
    moduleCode: "M18",
    kpTitle: "CPRI Overview",
    text: "Where is the Central Power Research Institute (CPRI) headquarters located?",
    options: ["New Delhi", "Bengaluru", "Mumbai", "Hyderabad"],
    correctOptionIndex: 1,
    explanation: "CPRI was established in 1960 and is headquartered in Bengaluru, Karnataka as the apex body for electrical power testing and research.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M18",
    kpTitle: "Power Grid & Frequency",
    text: "What is the standard operating frequency of the Indian National Power Grid?",
    options: ["50 Hz", "60 Hz", "25 Hz", "100 Hz"],
    correctOptionIndex: 0,
    explanation: "The Indian electricity grid operates at a nominal frequency of 50 Hz (with allowable operating band of 49.90 Hz to 50.05 Hz).",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  }
];

async function seed() {
  console.log("Starting high-yield question seeder...");
  const modules = await prisma.cPRIModule.findMany({
    include: {
      topics: {
        include: {
          knowledgePoints: true,
        },
      },
    },
  });

  const moduleMap = new Map();
  for (const m of modules) {
    moduleMap.set(m.code, m);
  }

  let inserted = 0;
  for (const q of HIGH_YIELD_QUESTIONS) {
    const mod = moduleMap.get(q.moduleCode);
    if (!mod) continue;

    // Find or pick a knowledge point under this module
    let kp = mod.topics.flatMap((t) => t.knowledgePoints)[0];
    if (!kp) continue;

    // Check if duplicate exists
    const existing = await prisma.cPRIQuestion.findFirst({
      where: { text: q.text },
    });

    if (!existing) {
      await prisma.cPRIQuestion.create({
        data: {
          knowledgePointId: kp.id,
          text: q.text,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
          explanation: q.explanation,
          difficulty: q.difficulty,
          sourceType: q.sourceType,
          cpriRelevance: q.cpriRelevance,
          verificationStatus: "VERIFIED",
        },
      });
      inserted++;
    }
  }

  const finalCount = await prisma.cPRIQuestion.count();
  console.log(`Successfully inserted ${inserted} sample high-yield questions. Total in DB: ${finalCount}`);
}

seed().finally(() => prisma.$disconnect());
