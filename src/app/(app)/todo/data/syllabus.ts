// Syllabus Data - CPRI Assistant Grade II and SSC CGL Expansion
// Source: User-provided syllabus document

import type { SyllabusSubject, SyllabusExam, SyllabusTopic, SyllabusSubtopic } from "../types";

const createSubtopic = (name: string): SyllabusSubtopic => ({
  id: name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""),
  name,
});

const createTopic = (id: string, name: string, subtopicNames: string[]): SyllabusTopic => ({
  id,
  name,
  subtopics: subtopicNames.map(createSubtopic),
});

// Reasoning Subject
const reasoningCPRI: SyllabusExam = {
  id: "CPRI",
  label: "CPRI Assistant Grade II",
  topics: [
    createTopic("analogy", "Analogy", [
      "Word analogy",
      "Semantic analogy",
      "Number analogy",
      "Alphabet analogy",
    ]),
    createTopic("classification", "Classification", [
      "Word classification",
      "Number classification",
      "Letter classification",
      "Semantic classification",
    ]),
    createTopic("series", "Series", [
      "Number series",
      "Alphabet series",
      "Word series",
      "Mixed series",
    ]),
    createTopic("coding-decoding", "Coding-Decoding", [
      "Letter coding",
      "Number coding",
      "Symbol coding",
      "Substitution coding",
    ]),
    createTopic("blood-relations", "Blood Relations", [
      "Family tree",
      "Coded relations",
      "Pointing relations",
    ]),
    createTopic("direction-distance", "Direction & Distance", [
      "Direction sense",
      "Distance calculation",
      "Shadow-based directions",
    ]),
    createTopic("ranking-order", "Ranking & Order", [
      "Position from left/right",
      "Interchange of positions",
      "Total persons in row",
    ]),
    createTopic("syllogism", "Syllogism", [
      "Two-statement syllogism",
      "Three-statement syllogism",
      "Possibility cases",
    ]),
    createTopic("venn-diagrams", "Venn Diagrams", [
      "Basic Venn diagrams",
      "Logical Venn diagrams",
    ]),
    createTopic("mathematical-operations", "Mathematical Operations", [
      "Sign interchange",
      "Equation solving",
      "Inequality",
    ]),
    createTopic("arithmetical-reasoning", "Arithmetical Reasoning", [
      "Age problems",
      "Clock problems",
      "Calendar problems",
    ]),
    createTopic("logical-statement-reasoning", "Logical/Statement Reasoning", [
      "Statements and conclusions",
      "Statements and assumptions",
      "Statements and arguments",
      "Statements and course of action",
    ]),
    createTopic("non-verbal-reasoning", "Basic Non-Verbal Reasoning", [
      "Mirror images",
      "Water images",
      "Embedded figures",
      "Pattern completion",
    ]),
  ],
};

const reasoningSSCCGL: SyllabusExam = {
  id: "SSC_CGL",
  label: "SSC CGL Expansion",
  topics: [
    createTopic("symbolic-operations", "Symbolic Operations", [
      "Symbol substitution",
      "Interchange of signs",
      "Lunatic symbol problems",
    ]),
    createTopic("trends", "Trends", [
      "Number trends",
      "Alphabet trends",
      "Complex pattern trends",
    ]),
    createTopic("space-orientation", "Space Orientation", [
      "Spatial visualization",
      "3D figure rotation",
      "Dice problems",
    ]),
    createTopic("advanced-embedded-figures", "Advanced Embedded Figures", [
      "Complex embedded figures",
      "Hidden figure detection",
    ]),
    createTopic("advanced-figure-series", "Advanced Figure Series", [
      "Complex figure sequences",
      "Multi-pattern series",
    ]),
    createTopic("word-building", "Word Building", [
      "Jumbled letters",
      "Meaningful word formation",
      "Word construction",
    ]),
    createTopic("critical-thinking", "Critical Thinking", [
      "Logical deduction",
      "Analytical reasoning",
      "Decision making",
    ]),
    createTopic("advanced-problem-solving", "Advanced Problem Solving", [
      "Complex puzzles",
      "Multi-concept problems",
    ]),
    createTopic("emotional-intelligence", "Emotional Intelligence", [
      "Understanding emotions",
      "Social awareness",
    ]),
    createTopic("social-intelligence", "Social Intelligence", [
      "Interpersonal skills",
      "Social perception",
    ]),
    createTopic("advanced-spatial-visualization", "Advanced Spatial Visualization", [
      "Paper folding",
      "Paper cutting",
      "Complex 3D visualization",
    ]),
    createTopic("complex-figure-manipulation", "Complex Figure Manipulation", [
      "Figure matrix",
      "Pattern completion (advanced)",
      "Figure analogy (advanced)",
    ]),
  ],
};

// Mathematics/Quantitative Aptitude Subject
const mathematicsCPRI: SyllabusExam = {
  id: "CPRI",
  label: "CPRI Assistant Grade II",
  topics: [
    createTopic("number-system", "Number System", [
      "Types of numbers",
      "Divisibility rules",
      "LCM and HCF",
      "Unit digit calculation",
    ]),
    createTopic("simplification", "Simplification", [
      "BODMAS rule",
      "Fractions and decimals",
      "Square and cube roots",
    ]),
    createTopic("percentage", "Percentage", [
      "Percentage increase/decrease",
      "Successive percentage",
      "Reverse percentage",
    ]),
    createTopic("ratio-proportion", "Ratio & Proportion", [
      "Simple ratio",
      "Compound ratio",
      "Proportion problems",
      "Partnership",
    ]),
    createTopic("average", "Average", [
      "Simple average",
      "Weighted average",
      "Average speed",
    ]),
    createTopic("profit-loss-discount", "Profit, Loss & Discount", [
      "Profit and loss percentage",
      "Successive discount",
      "Marked price",
    ]),
    createTopic("simple-compound-interest", "Simple & Compound Interest", [
      "Simple interest",
      "Compound interest",
      "Difference between SI and CI",
    ]),
    createTopic("time-work", "Time & Work", [
      "Work efficiency",
      "Pipes and cisterns",
      "Work and wages",
    ]),
    createTopic("time-speed-distance", "Time, Speed & Distance", [
      "Average speed",
      "Relative speed",
      "Trains problems",
      "Boats and streams",
    ]),
    createTopic("basic-data-interpretation", "Basic Data Interpretation", [
      "Bar graphs",
      "Line graphs",
      "Pie charts",
      "Tables",
    ]),
  ],
};

const mathematicsSSCCGL: SyllabusExam = {
  id: "SSC_CGL",
  label: "SSC CGL Expansion",
  topics: [
    createTopic("algebra", "Algebra", [
      "Linear equations",
      "Quadratic equations",
      "Polynomials",
      "Identities",
    ]),
    createTopic("geometry", "Geometry", [
      "Lines and angles",
      "Triangles",
      "Circles",
      "Quadrilaterals",
    ]),
    createTopic("mensuration", "Mensuration", [
      "2D shapes area/perimeter",
      "3D shapes volume/surface area",
    ]),
    createTopic("trigonometry", "Trigonometry", [
      "Trigonometric ratios",
      "Identities",
      "Height and distance",
    ]),
    createTopic("statistics", "Statistics", [
      "Mean, median, mode",
      "Standard deviation",
      "Probability basics",
    ]),
    createTopic("probability", "Probability", [
      "Basic probability",
      "Conditional probability",
      "Dice and coin problems",
    ]),
  ],
};

// English Subject
const englishCPRI: SyllabusExam = {
  id: "CPRI",
  label: "CPRI Assistant Grade II",
  topics: [
    createTopic("vocabulary", "Vocabulary", [
      "Synonyms",
      "Antonyms",
      "One word substitution",
      "Idioms and phrases",
    ]),
    createTopic("grammar", "Grammar", [
      "Parts of speech",
      "Sentence structure",
      "Phrase and clause",
    ]),
    createTopic("subject-verb-agreement", "Subject-Verb Agreement", [
      "Basic agreement rules",
      "Complex agreement cases",
    ]),
    createTopic("tenses", "Tenses", [
      "Present tense",
      "Past tense",
      "Future tense",
      "Perfect tenses",
    ]),
    createTopic("articles", "Articles", [
      "Definite article",
      "Indefinite articles",
      "Zero article",
    ]),
    createTopic("prepositions", "Prepositions", [
      "Time prepositions",
      "Place prepositions",
      "Direction prepositions",
    ]),
    createTopic("error-detection", "Error Detection", [
      "Grammar errors",
      "Usage errors",
    ]),
    createTopic("fill-in-the-blanks", "Fill in the Blanks", [
      "Single fillers",
      "Double fillers",
      "Sentence completion",
    ]),
    createTopic("sentence-improvement", "Sentence Improvement", [
      "Error correction",
      "Better alternative",
    ]),
    createTopic("voice", "Voice", [
      "Active voice",
      "Passive voice",
    ]),
    createTopic("narration", "Narration", [
      "Direct speech",
      "Indirect speech",
    ]),
    createTopic("sentence-structure", "Sentence Structure", [
      "Simple sentences",
      "Compound sentences",
      "Complex sentences",
    ]),
    createTopic("cloze-test", "Cloze Test", [
      "Basic cloze passages",
      "Contextual filling",
    ]),
    createTopic("reading-comprehension", "Reading Comprehension", [
      "Short passages",
      "Fact-based questions",
      "Inference-based questions",
    ]),
  ],
};

const englishSSCCGL: SyllabusExam = {
  id: "SSC_CGL",
  label: "SSC CGL Expansion",
  topics: [
    createTopic("advanced-sentence-structure", "Advanced Sentence Structure", [
      "Sentence rearrangement",
      "Para jumbles",
      "Connectors and transitions",
    ]),
    createTopic("advanced-vocabulary", "Advanced Vocabulary", [
      "Difficult words",
      "Contextual vocabulary",
      "Phrasal verbs",
    ]),
    createTopic("homonyms-homophones", "Homonyms/Homophones", [
      "Commonly confused words",
      "Similar sounding words",
    ]),
    createTopic("sentence-shuffling", "Sentence Shuffling", [
      "Rearranging jumbled sentences",
      "Paragraph formation",
    ]),
    createTopic("passage-level-rearrangement", "Passage-Level Sentence Rearrangement", [
      "Complex para jumbles",
      "Theme-based ordering",
    ]),
    createTopic("advanced-cloze-passages", "Advanced Cloze Passages", [
      "Long cloze tests",
      "Thematic cloze",
    ]),
    createTopic("editorial-report-comprehension", "Editorial/Report-Based Comprehension", [
      "Long passages",
      "Editorial analysis",
      "Critical reading",
    ]),
    createTopic("higher-level-inference", "Higher-Level Inference", [
      "Implicit meaning",
      "Author's tone",
      "Purpose identification",
    ]),
    createTopic("difficult-contextual-vocabulary", "Difficult Contextual Vocabulary", [
      "Word meaning in context",
      "Nuanced vocabulary",
    ]),
    createTopic("advanced-error-detection", "Advanced Error Detection", [
      "Complex grammar errors",
      "Stylistic errors",
    ]),
  ],
};

// General Awareness Subject
const generalAwarenessCPRI: SyllabusExam = {
  id: "CPRI",
  label: "CPRI Assistant Grade II",
  topics: [
    createTopic("indian-history", "Indian History", [
      "Ancient India",
      "Medieval India",
      "Modern India",
      "Freedom struggle",
    ]),
    createTopic("indian-polity", "Indian Polity", [
      "Constitution",
      "Parliament",
      "Judiciary",
      "Local governance",
    ]),
    createTopic("geography", "Geography", [
      "Physical geography",
      "Indian geography",
      "Climate",
      "Resources",
    ]),
    createTopic("indian-economy", "Indian Economy", [
      "Basic economics",
      "Indian economic system",
      "Budget and planning",
    ]),
    createTopic("general-science", "General Science", [
      "Physics basics",
      "Chemistry basics",
      "Biology basics",
    ]),
    createTopic("environment", "Environment", [
      "Ecology",
      "Environmental issues",
      "Conservation",
    ]),
    createTopic("culture", "Culture", [
      "Indian culture",
      "Festivals",
      "Dance forms",
      "Art forms",
    ]),
    createTopic("current-affairs", "Current Affairs", [
      "National news",
      "International news",
      "Sports",
      "Awards",
    ]),
  ],
};

const generalAwarenessSSCCGL: SyllabusExam = {
  id: "SSC_CGL",
  label: "SSC CGL Expansion",
  topics: [
    createTopic("detailed-indian-culture", "Detailed Indian Culture", [
      "Art and architecture",
      "Literature",
      "Classical dance forms",
      "Music traditions",
    ]),
    createTopic("scientific-research", "Scientific Research", [
      "Space missions",
      "Defence technology",
      "Recent discoveries",
    ]),
    createTopic("international-organizations", "International Organizations", [
      "UN and agencies",
      "World Bank",
      "IMF",
      "WHO",
    ]),
    createTopic("world-geography", "World Geography", [
      "Continents and oceans",
      "Countries and capitals",
      "Important places",
    ]),
    createTopic("economic-developments", "Economic Developments", [
      "Global economy",
      "Economic summits",
      "Trade agreements",
    ]),
    createTopic("applied-science", "Applied Science", [
      "Technology advances",
      "Scientific applications",
    ]),
    createTopic("government-institutions", "Government Institutions", [
      "Constitutional bodies",
      "Regulatory bodies",
      "Important schemes",
    ]),
    createTopic("constitutional-developments", "Constitutional Developments", [
      "Amendments",
      "Important cases",
      "Constitutional provisions",
    ]),
    createTopic("static-gk", "Static GK", [
      "Important personalities",
      "Books and authors",
      "First in India/World",
    ]),
    createTopic("important-places-personalities", "Important Places and Personalities", [
      "Historical places",
      "Famous personalities",
      "Headquarters",
    ]),
    createTopic("sports-awards", "Sports and Awards", [
      "Major tournaments",
      "National awards",
      "International honors",
    ]),
    createTopic("international-events", "International Events", [
      "Summits and conferences",
      "International days",
      "Global initiatives",
    ]),
  ],
};

export const SYLLABUS: SyllabusSubject[] = [
  {
    id: "reasoning",
    label: "General Intelligence & Reasoning",
    exams: [reasoningCPRI, reasoningSSCCGL],
  },
  {
    id: "mathematics",
    label: "Mathematics (Quantitative Aptitude)",
    exams: [mathematicsCPRI, mathematicsSSCCGL],
  },
  {
    id: "general-awareness",
    label: "General Awareness",
    exams: [generalAwarenessCPRI, generalAwarenessSSCCGL],
  },
  {
    id: "english",
    label: "English",
    exams: [englishCPRI, englishSSCCGL],
  },
];

export const syllabusSubjects = SYLLABUS;

export const SOURCE_METADATA = {
  sourceType: "user-uploaded-syllabus" as const,
  sourceName: "Pasted markdown(20260821-170938).md",
};
