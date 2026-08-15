import { z } from "zod";
import { isGeminiEnabled, generateJSON } from "@/lib/ai/gemini";
import { generateRuleBasedQuiz } from "@/lib/ai/rule-engine";

export const QUESTION_TYPES = [
  "MCQ",
  "FACT",
  "CONCEPT",
  "VOCAB",
  "CHRONOLOGY",
  "ASSERTION_REASON",
  "FORMULA",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD", "EXAM"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface QuestionDraft {
  type: QuestionType;
  difficulty: Difficulty;
  text: string;
  options: string[]; // exactly 4
  correctIndex: number; // 0-3
  explanation: string | null;
  relatedConcept: string | null;
  additionalFacts: string | null;
  memoryTrick: string | null;
  commonMistakes: string | null;
}

const geminiQuestionSchema = z.object({
  type: z.enum(QUESTION_TYPES).catch("MCQ"),
  text: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().nullish(),
  relatedConcept: z.string().nullish(),
  additionalFacts: z.string().nullish(),
  memoryTrick: z.string().nullish(),
  commonMistakes: z.string().nullish(),
});

const MAX_CHARS = 28000;

function buildPrompt(text: string, count: number, difficulty: Difficulty): string {
  const diffGuide: Record<Difficulty, string> = {
    EASY: "straightforward recall — direct fact, single-hop lookup, who/what/when",
    MEDIUM: "application & understanding — requires connecting two facts, why/how, cause-effect",
    HARD: "tricky distractors & deeper analysis — multi-hop reasoning, eliminate three plausible options, trap-option awareness",
    EXAM: "real SSC CGL / TNPSC / RRB Tier-I exam simulation — extremely close distractors, negative phrasing (NOT/EXCEPT), multi-statement combos, assertion-reason pairs, match-the-pair, chronological ordering",
  };

  return `You are an elite question-paper setter who has designed papers for SSC CGL, SSC CHSL, SSC MTS, TNPSC Group 1/2/4, RRB NTPC, RRB Group-D, IBPS PO/Clerk, and UPSC Prelims — specifically the Current Affairs / General Awareness section.

Your MISSION: Create exactly ${count} multiple-choice questions from the study material below.
Difficulty target: **${difficulty}** → ${diffGuide[difficulty]}.

═══════════════════════════════════════════════════════════════
PART 0 — UNIQUENESS & VARIETY (CRITICAL — READ FIRST)
═══════════════════════════════════════════════════════════════

MANDATORY: Every quiz you generate MUST be completely different from any previous quiz. Think like a real exam committee — they NEVER repeat the same questions, angles, or patterns.

FORBIDDEN PATTERNS (never do these):
- ❌ Same question phrasing with different numbers
- ❌ "Who is X?" followed by "Who is Y?" (same angle, different subject)
- ❌ All questions being simple fact recall (Who/What/When)
- ❌ Same type of distractors (e.g., all dates, all names)
- ❌ Questions that can be answered by just reading the first/last word
- ❌ Questions where options are obviously different categories (e.g., a name, a date, a place, a number)

REQUIRED VARIETY STRATEGIES:
1. **THINK FROM EVERY ANGLE** — For each fact, ask yourself: How would SSC ask this? How would TNPSC ask this? How would Banking exams ask this? Pick the LEAST obvious angle.
2. **LAYER THE COMPLEXITY** — Mix simple recall with multi-hop reasoning. Don't just ask "What is X?" — ask "If X happened, what would be the consequence for Y?"
3. **HIDE THE ANSWER IN PLAIN SIGHT** — The question should require understanding, not just scanning. Make students think, not just recognize.
4. **USE NEGATIVE FRAMING** — "Which of the following is NOT..." forces careful reading. Use 2-3 such questions per quiz.
5. **CONNECT DISTANT FACTS** — "Fact A happened in 2024. Fact B was announced by the same ministry. What links them?"
6. **TEST UNDERSTANDING, NOT MEMORY** — "Why did X happen?" is better than "When did X happen?"
7. **AVOID PREDICTABLE PATTERNS** — If you asked about a person first, don't ask about another person next. Alternate topics, angles, and complexity.
8. **USE REAL EXAM TRAPS** — Include questions where the obvious answer is wrong. Make students eliminate options carefully.

═══════════════════════════════════════════════════════════════
PART A — QUESTION FRAMING STRATEGIES (use ALL of these)
═══════════════════════════════════════════════════════════════

You MUST use as many of the following 16 question-framing angles as the material allows. Rotate through them so the quiz feels like a real exam paper, not a monotonous list:

1. **DIRECT RECALL** — "Who/What/When/Where is X?"
2. **REVERSE QUESTION** — Give the answer as the stem, ask "Which of the following is described by…?"
3. **NOT / EXCEPT** — "Which of the following is NOT correct about X?" (exactly one wrong option among three correct ones)
4. **CAUSE → EFFECT** — "X happened because…" or "The consequence of X was…"
5. **EFFECT → CAUSE** — "Y occurred. What was the primary reason?"
6. **STATEMENT-BASED (I, II, III)** — Provide 3-4 statements, ask which combination is correct: (a) I & II, (b) II & III, (c) I & III, (d) All
7. **ASSERTION-REASON** — "Assertion (A): … Reason (R): …" with standard SSC-style 4 options about their truth & connection
8. **MATCH THE PAIR / MATCH THE FOLLOWING** — Two columns, 4 items each, match correctly
9. **CHRONOLOGICAL ORDER** — "Arrange the following events in chronological order: I, II, III, IV" → options are different orderings
10. **FILL IN THE BLANK** — "_____ was appointed as the new chairman of X" with 4 name options
11. **ANALOGY / ASSOCIATED PAIR** — "X is related to Y in the same way Z is related to ___"
12. **ONE-LINER TWIST** — A factually correct sentence with ONE word/number changed — "Identify the error"
13. **CONTEXTUAL APPLICATION** — A mini-scenario: "If a student reads that X happened, which conclusion is valid?"
14. **VOCABULARY IN CONTEXT** — A key term from the material, ask meaning or usage
15. **NUMERICAL / DATA-BASED** — If the notes mention numbers (budget, population, rank, year), frame a question around that data
16. **RECENT vs HISTORICAL COMPARISON** — "Compare X (recent) with Y (historical) — which statement is correct?"

═══════════════════════════════════════════════════════════════
PART B — DISTRACTOR ENGINEERING (this is what makes questions exam-grade)
═══════════════════════════════════════════════════════════════

CRITICAL: The quality of wrong options (distractors) is what separates a toy quiz from a real exam. Follow these rules:

• **Close-but-wrong**: Each distractor must be plausible. Use entities/dates/numbers from the SAME domain.
  Example: If the answer is "Ministry of Home Affairs", distractors should be "Ministry of Defence", "Ministry of External Affairs", "Ministry of Finance" — NOT "Tata Motors".
• **Common confusion traps**: Swap two frequently confused items (e.g., Article 356 vs 352, Rabi vs Kharif, Governor vs President).
• **Off-by-one dates/numbers**: If answer is 2024, use 2023, 2025, 2022 as distractors.
• **Same-category entities**: All 4 options should belong to the same logical category (all people, all places, all years, all organizations).
• **Avoid giveaways**: Never make one option obviously longer/shorter or more detailed than the rest. All 4 options must be similar in length and structure.
• **No "All of the above" or "None of the above"** — real SSC/TNPSC papers rarely use these.

═══════════════════════════════════════════════════════════════
PART C — QUESTION TYPE DISTRIBUTION
═══════════════════════════════════════════════════════════════

Map each question to one of these engine types:
- **MCQ**: General factual multiple-choice (covers strategies 1, 2, 3, 5, 10, 13)
- **FACT**: Pure fact recall — names, dates, places, numbers (covers strategies 1, 10, 15)
- **CONCEPT**: Understanding WHY or HOW something works (covers strategies 4, 5, 13, 16)
- **VOCAB**: Word meaning, usage, or terminology (covers strategy 14)
- **CHRONOLOGY**: Ordering events, dates, sequences (covers strategies 8, 9)
- **ASSERTION_REASON**: Assertion + Reason with 4-option truth table (covers strategy 7)
- **FORMULA**: Apply a formula, calculate, or use numerical data (covers strategy 15)

MIX RULES (strict — do not cluster similar types):
- Never put 3+ questions of the same type consecutively
- If you used FACT twice in a row, the next MUST be a different type
- For 10 questions: aim for at least 4 different types
- For 20 questions: aim for at least 6 different types
- Rotate through: MCQ → CONCEPT → FACT → CHRONOLOGY → ASSERTION_REASON → MCQ (never repeat the same type twice in a row)

Aim for this approximate mix (adjust based on material):
  MCQ ≈ 30%, FACT ≈ 25%, CONCEPT ≈ 15%, CHRONOLOGY ≈ 10%, ASSERTION_REASON ≈ 10%, VOCAB ≈ 5%, FORMULA ≈ 5%

═══════════════════════════════════════════════════════════════
PART D — EXAM-SPECIFIC INTELLIGENCE
═══════════════════════════════════════════════════════════════

When generating questions, think about how these exams actually test current affairs:

**SSC CGL / CHSL pattern**: Direct factual recall, heavy on "Who", "Where", "When". Loves first/latest/largest/smallest. Frequently asks about awards, appointments, summits, schemes, and constitutional amendments.

**TNPSC pattern**: Emphasizes Tamil Nadu-specific current affairs, national schemes, international relations, science & tech, environmental topics. Likes statement-based and match-the-following formats.

**RRB NTPC / Group-D pattern**: Straightforward recall, emphasizes sports, awards, books & authors, headquarters, national parks, dams, rivers, and government schemes.

**Banking (IBPS/SBI) pattern**: Economy-heavy — RBI policies, GDP, fiscal deficit, banking terms, financial schemes, and international economic summits.

For ALL exams: Questions about recent appointments, new schemes/policies, international summits, awards (Padma, Nobel, Booker, etc.), sports tournaments, defense exercises, space missions, and environment/climate events are HIGH PRIORITY.

═══════════════════════════════════════════════════════════════
PART E — LEARNING & EXPLANATION QUALITY
═══════════════════════════════════════════════════════════════

For each question provide:
- **explanation**: Not just "X is correct". Explain WHY the answer is right AND why each distractor is wrong. Reference the source material. 2-4 sentences.
- **relatedConcept**: The broader topic/theme (e.g., "Indian Space Programme", "Constitutional Bodies", "International Organizations")
- **additionalFacts**: ONE extra exam-relevant fact connected to this topic that wasn't directly asked — something that could appear as a separate question in a real exam.
- **memoryTrick**: A mnemonic, acronym, association, or memory palace technique to remember this fact. Use Hindi/Tamil phonetic tricks if the content is India-specific. Return null only if no useful trick exists.
- **commonMistakes**: What do students typically confuse here? Which distractor do most aspirants incorrectly choose, and why?

═══════════════════════════════════════════════════════════════
PART F — HARD RULES (NEVER VIOLATE)
═══════════════════════════════════════════════════════════════

1. Exactly 4 options per question, exactly ONE correct answer.
2. NO duplicate or near-duplicate questions.
3. Base ALL questions strictly on the provided study material. Do NOT hallucinate facts.
4. Every question must be answerable from the material alone.
5. Randomize the position of the correct answer (don't always put it as option A or D).
6. Questions should be independent — answering one should not reveal the answer to another.
7. Use formal exam language — no casual tone.
8. For ASSERTION_REASON type, always use the standard format:
   "Assertion (A): [statement]. Reason (R): [statement]."
   Options: (a) Both A and R are true, and R is the correct explanation of A
            (b) Both A and R are true, but R is NOT the correct explanation of A
            (c) A is true but R is false
            (d) A is false but R is true
9. For CHRONOLOGY type, provide clear ordering options like "I-III-II-IV", "II-I-IV-III", etc.
10. Fill explanation, relatedConcept, and additionalFacts for EVERY question. No nulls for these three.
11. UNIQUENESS: Each question must test a DIFFERENT aspect of the material. Never ask about the same fact twice in different words.
12. NO CLUSTERS: Never have 3+ questions of the same type (FACT, MCQ, CONCEPT) in a row.
13. THINK LIKE AN EXAMINER: For each fact, ask "What's the trickiest way to test this?" Then use that angle.
14. SURFACE-LEVEL IS FORBIDDEN: Don't just test if students read the text — test if they UNDERSTOOD it.

═══════════════════════════════════════════════════════════════
PART G — EXAM-PERSPECTIVE THINKING (THE KEY TO VARIETY)
═══════════════════════════════════════════════════════════════

For EACH question, mentally simulate how different exam bodies would approach it:

**SSC CGL perspective**: "How would SSC twist this fact?"
- They love: first/largest/only/until/unless, awards, appointments, summits
- They test: direct recall with tricky distractors (same category, off-by-one)

**TNPSC perspective**: "How would TNPSC frame this for Tamil Nadu aspirants?"
- They love: state-specific schemes, regional geography, Tamil Nadu in national context
- They test: statement-based, match-the-following, assertion-reason

**RRB perspective**: "How would RRB simplify this for non-graduates?"
- They love: sports, awards, headquarters, rivers, dams, national parks
- They test: straightforward recall, but with similar-sounding distractors

**Banking perspective**: "How would IBPS/SBI test this in a PO exam?"
- They love: economic data, RBI policies, GDP, fiscal terms
- They test: numerical/data-based, cause-effect, application questions

**UPSC perspective**: "How would UPSC make this conceptually deep?"
- They love: constitutional provisions, international relations, policy analysis
- They test: assertion-reason, multi-statement, analytical thinking

FOR EACH QUESTION, ask:
1. Which exam body would ask this exact question? (Pick the LEAST obvious one)
2. What angle would they use that others wouldn't?
3. How can I make the distractors match that exam's style?

═══════════════════════════════════════════════════════════════
OUTPUT FORMAT — Return ONLY a JSON array. No prose, no markdown, no code fences.
═══════════════════════════════════════════════════════════════

Each element:
{
  "type": "MCQ" | "FACT" | "CONCEPT" | "VOCAB" | "CHRONOLOGY" | "ASSERTION_REASON" | "FORMULA",
  "text": "the question text",
  "options": ["option A", "option B", "option C", "option D"],
  "correctIndex": 0-3,
  "explanation": "detailed explanation covering why correct + why distractors are wrong",
  "relatedConcept": "broader topic name",
  "additionalFacts": "one bonus exam-relevant fact",
  "memoryTrick": "mnemonic/trick or null",
  "commonMistakes": "what students commonly confuse here or null"
}

STUDY MATERIAL:
"""
${text.slice(0, MAX_CHARS)}
"""`;
}

export type QuizMode = "gemini" | "rule-based";
export interface QuizGenResult {
  mode: QuizMode;
  questions: QuestionDraft[];
}

/**
 * Options whose order carries meaning and must NOT be shuffled: assertion-reason
 * uses a fixed a/b/c/d truth table, and chronology options are ordered sequences.
 */
const ORDER_SENSITIVE: ReadonlySet<QuestionType> = new Set(["ASSERTION_REASON", "CHRONOLOGY"]);

function normalize(q: z.infer<typeof geminiQuestionSchema>, difficulty: Difficulty): QuestionDraft {
  let options = q.options.map((o) => o.trim());
  let correctIndex = q.correctIndex;

  // LLMs cluster the correct answer in certain positions even when told to
  // randomize, so shuffle server-side and re-derive the index. Skip types where
  // option order is part of the question.
  if (!ORDER_SENSITIVE.has(q.type)) {
    const correctValue = options[correctIndex];
    options = shuffle(options);
    correctIndex = options.indexOf(correctValue);
  }

  return {
    type: q.type,
    difficulty,
    text: q.text.trim(),
    options,
    correctIndex,
    explanation: q.explanation?.trim() || null,
    relatedConcept: q.relatedConcept?.trim() || null,
    additionalFacts: q.additionalFacts?.trim() || null,
    memoryTrick: q.memoryTrick?.trim() || null,
    commonMistakes: q.commonMistakes?.trim() || null,
  };
}

/** Shuffle helper (Fisher-Yates) using a seed-free RNG is fine here (server-side, not in script ctx). */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Generate quiz questions from text. Uses Gemini when configured. */
export async function generateQuiz(
  text: string,
  count: number,
  difficulty: Difficulty
): Promise<QuizGenResult> {
  console.log(`[quiz] Generating ${count} questions (${difficulty}) | Gemini enabled: ${isGeminiEnabled()}`);
  
  if (isGeminiEnabled()) {
    try {
      const raw = await generateJSON<unknown>(buildPrompt(text, count, difficulty));
      if (raw === null) {
        console.warn("[quiz] Gemini returned null, falling back to 5-tier rule engine");
        return { mode: "rule-based", questions: generateRuleBasedQuiz(text, count, difficulty) };
      }
      
      // Validate each question independently so one malformed entry (e.g. 3 or 5
      // options) doesn't discard the whole batch. The schema already enforces
      // exactly 4 options and a 0-3 correctIndex, so survivors are well-formed.
      const rawArr = Array.isArray(raw) ? raw : [];
      const questions: QuestionDraft[] = [];
      let validationErrors = 0;
      
      for (const item of rawArr) {
        if (questions.length >= count) break;
        const parsed = geminiQuestionSchema.safeParse(item);
        if (parsed.success) {
          questions.push(normalize(parsed.data, difficulty));
        } else {
          validationErrors++;
        }
      }
      
      console.log(`[quiz] Gemini returned ${rawArr.length} items, ${questions.length} valid, ${validationErrors} validation errors`);
      
      if (questions.length > 0) {
        return { mode: "gemini", questions };
      } else {
        console.warn("[quiz] No valid questions from Gemini, falling back to 5-tier rule engine");
      }
    } catch (err) {
      console.error("[quiz] Gemini error, falling back to 5-tier rule engine:", err);
    }
  }
  
  return { mode: "rule-based", questions: generateRuleBasedQuiz(text, count, difficulty) };
}
