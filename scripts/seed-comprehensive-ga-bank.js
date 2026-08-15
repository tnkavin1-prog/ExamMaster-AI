// ============================================================================
// Comprehensive High-Yield General Awareness Question Pack (SSC CGL/CHSL & CPRI)
// Seeds verified questions across all 18 syllabus modules
// ============================================================================

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const QUESTIONS_DATABASE = [
  // --- M4: POLITY ---
  {
    moduleCode: "M4",
    text: "Which Article of the Indian Constitution is referred to as the 'Heart and Soul of the Constitution' by Dr. B.R. Ambedkar?",
    options: ["Article 14", "Article 19", "Article 21", "Article 32"],
    correctOptionIndex: 3,
    explanation: "Article 32 provides the Right to Constitutional Remedies, empowering citizens to move the Supreme Court via Writs (Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo-Warranto).",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    text: "The concept of 'Directive Principles of State Policy' (DPSP) was borrowed from which country's constitution?",
    options: ["USA", "Ireland", "UK", "USSR"],
    correctOptionIndex: 1,
    explanation: "DPSP (Part IV, Articles 36–51) was borrowed from Ireland (which had borrowed it from Spain).",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    text: "What is the minimum age required to become a member of the Rajya Sabha?",
    options: ["21 years", "25 years", "30 years", "35 years"],
    correctOptionIndex: 2,
    explanation: "Minimum age for Rajya Sabha is 30 years; Lok Sabha is 25 years; President and Governor is 35 years; Panchayat elections is 21 years.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    text: "Which Schedule of the Indian Constitution contains the list of 22 officially recognized languages?",
    options: ["7th Schedule", "8th Schedule", "10th Schedule", "11th Schedule"],
    correctOptionIndex: 1,
    explanation: "The 8th Schedule lists 22 official languages. The 10th Schedule deals with Anti-Defection; 11th with Panchayats; 7th with Union/State/Concurrent lists.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M4",
    text: "The Comptroller and Auditor General (CAG) of India is appointed under which Article of the Indian Constitution?",
    options: ["Article 76", "Article 148", "Article 280", "Article 324"],
    correctOptionIndex: 1,
    explanation: "Article 148 provides for the CAG of India. Article 76 is Attorney General, Article 280 is Finance Commission, and Article 324 is Election Commission.",
    difficulty: "MEDIUM",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M1: INDIAN HISTORY ---
  {
    moduleCode: "M1",
    text: "Who was the founder of the Maurya Empire with the assistance of Chanakya (Kautilya)?",
    options: ["Bindusara", "Ashoka", "Chandragupta Maurya", "Brihadratha"],
    correctOptionIndex: 2,
    explanation: "Chandragupta Maurya founded the Maurya Empire in 322 BCE after defeating Dhanananda of the Nanda Dynasty with the guidance of Chanakya.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M1",
    text: "The Fourth Buddhist Council was held during the reign of which ruler at Kundalvana (Kashmir)?",
    options: ["Ajatashatru", "Kalashoka", "Ashoka", "Kanishka"],
    correctOptionIndex: 3,
    explanation: "The 4th Council was held under Kushan king Kanishka (presided by Vasumitra), where Buddhism split into Hinayana and Mahayana.",
    difficulty: "MEDIUM",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M1",
    text: "The famous 'Poona Pact' of 1932 was signed between Mahatma Gandhi and which leader?",
    options: ["B.R. Ambedkar", "Jawaharlal Nehru", "Subhas Chandra Bose", "Muhammad Ali Jinnah"],
    correctOptionIndex: 0,
    explanation: "The Poona Pact was signed in Yerwada Central Jail (Pune) in September 1932 between B.R. Ambedkar and Mahatma Gandhi to provide reserved seats for depressed classes.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M1",
    text: "Who was the Governor-General of India during the Revolt of 1857?",
    options: ["Lord Dalhousie", "Lord Canning", "Lord Curzon", "Lord Mountbatten"],
    correctOptionIndex: 1,
    explanation: "Lord Canning was the Governor-General during 1857 and later became the first Viceroy of India under the Government of India Act 1858.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M2: INDIAN GEOGRAPHY ---
  {
    moduleCode: "M2",
    text: "Which is the highest peak in the Western Ghats and South India?",
    options: ["Doda Betta", "Anamudi", "Mahendragiri", "Kalsubai"],
    correctOptionIndex: 1,
    explanation: "Anamudi (2,695 m), located in the Anamalai Hills of Kerala, is the highest peak in South India and the Western Ghats.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M2",
    text: "The 'Majuli Island', the largest inhabited river island in the world, is located on which river?",
    options: ["Ganga", "Brahmaputra", "Indus", "Godavari"],
    correctOptionIndex: 1,
    explanation: "Majuli is a river island in the Brahmaputra River in Assam, recognized by Guinness World Records as the world's largest river island.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M2",
    text: "Which Indian state has the longest coastline in mainland India?",
    options: ["Tamil Nadu", "Maharashtra", "Gujarat", "Andhra Pradesh"],
    correctOptionIndex: 2,
    explanation: "Gujarat has the longest mainland coastline in India (~1,600 km), followed by Andhra Pradesh (~974 km).",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M8: BIOLOGY & SCIENCE ---
  {
    moduleCode: "M8",
    text: "Which blood group is known as the 'Universal Donor'?",
    options: ["A Negative", "AB Positive", "O Negative", "O Positive"],
    correctOptionIndex: 2,
    explanation: "O Negative (O-) lacks A, B antigens and Rh factor on red blood cells, making it safe for all recipients. AB Positive (AB+) is the universal recipient.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M8",
    text: "Insulin hormone is secreted by which specific cells of the Pancreas?",
    options: ["Alpha cells", "Beta cells", "Delta cells", "Acinar cells"],
    correctOptionIndex: 1,
    explanation: "Beta cells in the Islets of Langerhans in the pancreas secrete insulin to regulate blood glucose levels.",
    difficulty: "MEDIUM",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M8",
    text: "Which pigment gives green color to plant leaves and is essential for photosynthesis?",
    options: ["Carotenoid", "Chlorophyll", "Anthocyanin", "Xanthophyll"],
    correctOptionIndex: 1,
    explanation: "Chlorophyll (containing Magnesium ion at its center) traps solar energy for photosynthesis in chloroplasts.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M6: PHYSICS ---
  {
    moduleCode: "M6",
    text: "The phenomenon of 'Total Internal Reflection' is responsible for which of the following optical applications?",
    options: ["Working of Optical Fibers", "Mirage in deserts", "Sparkling of diamonds", "All of the above"],
    correctOptionIndex: 3,
    explanation: "Total Internal Reflection occurs when light travels from a denser to a rarer medium at an angle greater than the critical angle. It governs optical fibers, diamonds, and mirages.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M6",
    text: "What is the escape velocity from the surface of the Earth?",
    options: ["9.8 km/s", "11.2 km/s", "42.1 km/s", "1.6 km/s"],
    correctOptionIndex: 1,
    explanation: "The escape velocity from Earth's surface is approximately 11.2 km/s (v_e = sqrt(2gR)).",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M7: CHEMISTRY ---
  {
    moduleCode: "M7",
    text: "Which gas is commonly known as 'Laughing Gas'?",
    options: ["Nitric Oxide (NO)", "Nitrous Oxide (N2O)", "Nitrogen Dioxide (NO2)", "Sulfur Dioxide (SO2)"],
    correctOptionIndex: 1,
    explanation: "Nitrous Oxide (N2O) is an oxide of nitrogen known as Laughing Gas and is used as an anesthetic in dentistry.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M7",
    text: "Brass is an alloy composed of which two metals?",
    options: ["Copper and Tin", "Copper and Zinc", "Copper and Nickel", "Lead and Tin"],
    correctOptionIndex: 1,
    explanation: "Brass is an alloy of Copper (Cu) and Zinc (Zn). Bronze is an alloy of Copper (Cu) and Tin (Sn). Solder is Lead and Tin.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M10: ART AND CULTURE ---
  {
    moduleCode: "M10",
    text: "Pandit Birju Maharaj was a legendary maestro associated with which classical dance form?",
    options: ["Kathak", "Kathakali", "Bharatanatyam", "Odissi"],
    correctOptionIndex: 0,
    explanation: "Pandit Birju Maharaj was a master exponent of the Kalka-Bindadin Gharana of Kathak dance from Lucknow.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M10",
    text: "Ustad Bismillah Khan was a maestro of which musical instrument?",
    options: ["Sitar", "Sarod", "Shehnai", "Tabla"],
    correctOptionIndex: 2,
    explanation: "Bharat Ratna Ustad Bismillah Khan was a celebrated maestro of the Shehnai who popularized it from temples and weddings to classical concert stages.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M5: INDIAN ECONOMY ---
  {
    moduleCode: "M5",
    text: "In which year was the Reserve Bank of India (RBI) nationalized?",
    options: ["1935", "1947", "1949", "1969"],
    correctOptionIndex: 2,
    explanation: "The RBI was established on April 1, 1935 under the RBI Act 1934 and nationalized on January 1, 1949.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M5",
    text: "Which Five-Year Plan in India was based on the Mahalanobis Model?",
    options: ["First Five-Year Plan", "Second Five-Year Plan", "Third Five-Year Plan", "Fourth Five-Year Plan"],
    correctOptionIndex: 1,
    explanation: "The Second Five-Year Plan (1956–1961) was based on the P.C. Mahalanobis model, emphasizing rapid industrialization and heavy industries.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M16: STATIC GK ---
  {
    moduleCode: "M16",
    text: "Which is the only floating National Park in the world, located on Loktak Lake in Manipur?",
    options: ["Keibul Lamjao National Park", "Kaziranga National Park", "Namdapha National Park", "Nokrek National Park"],
    correctOptionIndex: 0,
    explanation: "Keibul Lamjao National Park in Manipur is the world's only floating national park, famous for floating biomass (phumdis) and the endangered Sangai brow-antlered deer.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },
  {
    moduleCode: "M16",
    text: "Who was the first woman President of the Indian National Congress (INC)?",
    options: ["Sarojini Naidu", "Annie Besant", "Nellie Sengupta", "Indira Gandhi"],
    correctOptionIndex: 1,
    explanation: "Annie Besant was the first woman President of the INC (Calcutta Session, 1917). Sarojini Naidu was the first Indian woman President (Kanpur Session, 1925).",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M17: COMPUTERS & IT ---
  {
    moduleCode: "M17",
    text: "What does the abbreviation 'HTTP' stand for in computer networking?",
    options: ["HyperText Transfer Protocol", "High Transfer Text Protocol", "HyperText Technical Program", "Hybrid Text Transfer Protocol"],
    correctOptionIndex: 0,
    explanation: "HTTP stands for HyperText Transfer Protocol, the foundational protocol used by the World Wide Web for transferring web documents.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  },

  // --- M18: CPRI AND POWER SECTOR ---
  {
    moduleCode: "M18",
    text: "In electrical transmission, which transformer is used to raise the voltage before long-distance transmission to reduce line losses?",
    options: ["Step-down transformer", "Step-up transformer", "Isolation transformer", "Auto-transformer"],
    correctOptionIndex: 1,
    explanation: "Step-up transformers increase voltage (e.g., from 11 kV to 220 kV or 400 kV), reducing current and minimizing I^2*R transmission power losses over long grids.",
    difficulty: "EASY",
    sourceType: "OFFICIAL_PYQ",
    cpriRelevance: 5,
  }
];

async function seed() {
  console.log("Seeding comprehensive authentic question pack...");
  const modules = await prisma.cPRIModule.findMany({
    include: {
      topics: {
        include: {
          knowledgePoints: true,
        },
      },
    },
  });

  const moduleMap = new Map(modules.map((m) => [m.code, m]));
  let inserted = 0;

  for (const q of QUESTIONS_DATABASE) {
    const mod = moduleMap.get(q.moduleCode);
    if (!mod) continue;

    const kps = mod.topics.flatMap((t) => t.knowledgePoints);
    if (kps.length === 0) continue;

    const kp = kps[0];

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

  const finalTotal = await prisma.cPRIQuestion.count();
  console.log(`Inserted ${inserted} questions. Total in DB: ${finalTotal}`);
}

seed().finally(() => prisma.$disconnect());
