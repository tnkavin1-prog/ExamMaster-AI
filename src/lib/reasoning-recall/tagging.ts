/**
 * Rule-based topic/tag assignment for reasoning questions.
 *
 * This is the offline fallback that runs for every import regardless of AI
 * availability. AI enrichment (ai-enrich.ts) can later refine topic + difficulty,
 * but the system must never depend on it.
 */
import { RECALL_CONFIG } from "./config";

export interface TagInfo {
  topic: string | null;
  subtopic: string | null;
  tags: string[];
}

interface Rule {
  topic: string;
  subtopic?: string;
  patterns: RegExp[];
  tags?: string[];
}

/** Curated keyword rules for standard reasoning topics. Order matters —
 * first matching rule wins. */
const RULES: Rule[] = [
  { topic: "Syllogism", patterns: [/syllogis/i, /statement.*(?:conclusion|conclusions)/i, /all (?:cats|dogs|men)\b/i, /\bconclusion\b.*\ball\b/i], tags: ["Syllogism"] },
  { topic: "Coding-Decoding", patterns: [/cod(?:ed|ing)/i, /\bcode\b/i, /\bdecod/i, /letter\s*is\s*(?:coded|written)\s*as/i], tags: ["Coding-Decoding"] },
  { topic: "Blood Relations", patterns: [/blood\s*relat/i, /\b(?:mother|father|son|daughter|brother|sister|grandfather|uncle|aunt|nephew|niece|wife|husband)\b.*\b(?:how|relationship|pointing|introduce|said)\b/i, /\bpointing\b.*\b(?:man|woman|boy)\b/i, /family\s*tree/i], tags: ["Blood Relations"] },
  { topic: "Direction Sense", patterns: [/directions?/i, /north|south|east|west\b/i, /walk(?:s|ed)?\s*\d+\s*(?:km|metre|meter|m)/i, /\bkm\b.*\b(?:north|south|east|west)\b/i], tags: ["Direction Sense"] },
  { topic: "Seating Arrangement", patterns: [/seating\s*arrangement/i, /sit(?:s|ting)?\s*(?:in|around|opposite)/i, /\b(?:clockwise|anticlockwise)\b/i, /facing\s*(?:each other|the centre|north|south)/i, /nine\s*persons/i, /\d+\s+persons?\s+(?:sit|are\s+sitting)/i], tags: ["Seating Arrangement"] },
  { topic: "Puzzle", patterns: [/puzzle/i, /arrang\w*\s*\d+\s*(?:books|boxes|pens|children|persons)/i, /\d+\s*(?:boxes|books|floors|people)\s*(?:labeled|numbered|are\s+arranged)/i, /floor\s*(?:arrangement|puzzle)/i, /lives?\s+on\s+\d+[a-z]*\s+floor/i], tags: ["Puzzle"] },
  { topic: "Number Series", patterns: [/series/i, /sequence\s*of\s*numbers/i, /next\s*number\b/i, /missing\s*number\b/i, /\b\d+\s*,\s*\d+\s*,\s*\d+\s*,/], tags: ["Series"] },
  { topic: "Coding-Decoding", subtopic: "Letter Series", patterns: [/letter\s*series/i, /alphabet\s*series/i], tags: ["Series"] },
  { topic: "Analogy", patterns: [/analog/i, /\b:\s*[A-Za-z]+\s*::/i, /word\s*analogy/i], tags: ["Analogy"] },
  { topic: "Classification", patterns: [/odd\s*(?:one|number|word|out)/i, /find\s+the\s+(?:odd|different|unlike)\b/i, /belong\s*to\s*the\s*(?:same|group)/i, /which\s+of\s+the\s+following\s+(?:is\s+different|does\s+not\s+belong)/i], tags: ["Classification"] },
  { topic: "Clock & Calendar", patterns: [/clock/i, /calendar/i, /\b(?:day|date)\b.*\b(?:of\s+the\s+week|tomorrow|yesterday|after\s+\d+\s+days)\b/i, /\b\w+day\b.*\b(?:after|before)\b.*\b\w+day\b/i], tags: ["Clock & Calendar"] },
  { topic: "Alphabet Position", patterns: [/alphabet/i, /letter\s*position/i, /\b[a-z]\b.*\bposition/i, /letters?\s+(?:of\s+the\s+)?(?:word|alphabet)\b/i], tags: ["Alphabet"] },
  { topic: "Missing Number", patterns: [/missing\s*number/i, /\?\s*=|=\s*\?/i, /find\s+the\s+value\s+of\s+\?/i, /(?:matrix|table|figure)\s*.*\?\s/i], tags: ["Missing Number"] },
  { topic: "Inequality", patterns: [/inequalit/i, /[<>]=?\s*statement/i, /\bstatement[s]?.*\s*[<>]/i, /\b(?:greater|lesser|more)\b.*\b(?:than|equal)\b/i], tags: ["Inequality"] },
  { topic: "Venn Diagram", patterns: [/venn/i, /\b(?:doctors?\b.*\b(?:teachers?|engineers?)\b|\bengineers?\b.*\bdoctors?)\b/i], tags: ["Venn Diagram"] },
  { topic: "Dice & Cube", patterns: [/dice/i, /\bdie\b/i, /cube/i], tags: ["Dice & Cube"] },
  { topic: "Ranking", patterns: [/rank(?:ed|s)?\b/i, /from\s+(?:the\s+)?(?:top|bottom|left|right|front|back)\b/i, /position\s+in\s+the\s+(?:row|queue|class)/i], tags: ["Ranking"] },
  { topic: "Percentage", patterns: [/percent(?:age)?/i, /\d+\s*%/i, /per cent/i], tags: ["Percentage"] },
  { topic: "Profit & Loss", patterns: [/profit/i, /\bloss\b/i, /cost\s*price/i, /selling\s*price/i, /\b(?:marked|discount)\b/i], tags: ["Profit & Loss"] },
  { topic: "Ratio & Proportion", patterns: [/ratio/i, /\bproportion\b/i, /:\s*\d+\s*(?:and|::)\s*\d+\s*:\s*\d+/i, /share\s*(?:in|of)\s*the\s*ratio/i], tags: ["Ratio"] },
  { topic: "Time & Work", patterns: [/work\b/i, /\b(?:man|men|worker|persons?)\b.*\b(?:days?|hours?)\b/i, /fill(?:ed|s)?\s*a\s*tank/i, /pipe\s*(?:a|b)|tap\b/i, /\b(?:X|Y|Z|A|B)\b.*\b(?:days?|hours?)\b.*\b(?:complete|finish|do)\b/i], tags: ["Time & Work"] },
  { topic: "Speed & Distance", patterns: [/speed/i, /distance/i, /train.*(?:cross|pass|speed)/i, /\bkm\/h\b/i, /\bkmph\b/i, /walk(?:s|ed)?\s+at\b/i, /car\s+(?:travel|moves)/i], tags: ["Speed & Distance"] },
  { topic: "Simple & Compound Interest", patterns: [/simple\s+interest/i, /compound\s+interest/i, /\bprincipal\b/i, /\brate\s+of\s+interest\b/i], tags: ["Interest"] },
  { topic: "Mixture & Allegation", patterns: [/mixture/i, /allegation/i, /pure\s+water/i, /solution\s+of\s+water/i], tags: ["Mixture"] },
  { topic: "Partnership", patterns: [/partnership/i, /invest(?:ed|s)?\s*(?:₹|rs\.?|rupees)?\s*\d+/i, /capital\s*of/i, /profit\s*sharing/i], tags: ["Partnership"] },
  { topic: "Data Sufficiency", patterns: [/data\s+suffic/i, /statement[s]?\s*(?:i|ii|iii)\b/i, /sufficient\s*to\s*answer/i, /either\s*alone\b/i], tags: ["Data Sufficiency"] },
  { topic: "Number System", patterns: [/number\s+system/i, /\bdivisibl/i, /\bhcf\b|\blcm\b/i, /\bprime\s*number\b/i, /\bsquare\b/i, /\bperfect\s*(?:square|cube)\b/i, /unit\s*digit/i, /sum\s+of\s+(\d+\s+)?consecutive/i, /\bremainder\b/i, /\bdigit\b/i], tags: ["Number System"] },
  { topic: "Arithmetic", patterns: [/average\b/i, /\bsum\b.*\b\d+\b/i, /(?:sell|buy|purchase|earn|spend|saved?)\b.*\b(?:₹|rs\.?|rupees)?\s*\d+/i, /age(?:s)?\b.*\b(?:years?|year)\b/i, /\bsucceed(s|ed)?\b|\bcumulative\b/i], tags: ["Arithmetic"] },
  { topic: "Statement & Assumption", patterns: [/statement.*assumption/i, /\bassumption\b/i, /courses\s*of\s*action/i, /statement\s*and\s*argument/i, /\bargument\b/i], tags: ["Statement & Assumption"] },
  { topic: "Decision Making", patterns: [/decision\s*making/i, /\b(?:qualify|eligible|applicant|candidate)\b/i], tags: ["Decision Making"] },
  { topic: "Logical Order", patterns: [/logical\s*order/i, /meaningful\s*order/i, /arrange\s*in\s*the\s*correct\s*order/i, /sequence\s*of\s*words/i], tags: ["Logical Order"] },
  { topic: "Venn & Venn Diagram", patterns: [/venn\s*diagram/i], tags: ["Venn Diagram"] },
  { topic: "General", patterns: [/.*/], tags: [] },
];

/** Lowercase + NFKC + collapse for rule matching. */
function ruleKey(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Assign topic/subtopic/tags from question text + options using the rules. */
export function classifyQuestion(text: string, options: string[]): TagInfo {
  const haystack = ruleKey([text, ...options].join(" \n "));
  const topicHits: { topic: string; subtopic?: string; tags: string[] }[] = [];
  for (const rule of RULES) {
    if (rule.topic === "General") continue;
    if (rule.patterns.some((p) => p.test(haystack))) {
      topicHits.push({ topic: rule.topic, subtopic: rule.subtopic, tags: rule.tags ?? [rule.topic] });
      if (topicHits.length >= 3) break;
    }
  }
  if (topicHits.length === 0) {
    return { topic: null, subtopic: null, tags: [] };
  }
  const primary = topicHits[0];
  const tags: string[] = [];
  for (const h of topicHits) for (const t of h.tags) if (!tags.includes(t)) tags.push(t);
  return { topic: primary.topic, subtopic: primary.subtopic ?? null, tags };
}

/** Rough difficulty estimate purely from the text (1-3 → EASY/MEDIUM/HARD). */
export function estimateDifficulty(text: string, options: string[]): "EASY" | "MEDIUM" | "HARD" {
  const t = ruleKey(text);
  const len = t.length;
  const multi = /\d+\s*(?:and|,)\s*\d+/.test(text);
  const conditional = /\b(?:if|then|but|unless|provided that|after|before)\b/.test(t);
  const numeric = /\d+/.test(text);
  let score = 0;
  if (len > 90) score += 1;
  if (multi) score += 1;
  if (conditional) score += 1;
  if (numeric && len > 60) score += 1;
  if (options.length > 4) score += 1;
  if (score >= 3) return "HARD";
  if (score >= 1) return "MEDIUM";
  return "EASY";
}

/**
 * Importance score (0-100) from import-time signals.
 * Recurrence across sources is the strongest evidence of importance.
 */
export function computeImportance(opts: {
  sourceCount: number; // distinct sources containing this question
  duplicateOccurrences: number; // total occurrences (within+across docs)
  clusterSize: number; // 0 when unclustered
  topicRelevance: number; // 0-15 (rule-based/AI)
  difficulty: "EASY" | "MEDIUM" | "HARD";
}): number {
  const { importance } = RECALL_CONFIG;
  const recurrence = Math.max(0, opts.sourceCount - 1);
  const inDocDup = Math.max(0, opts.duplicateOccurrences - opts.sourceCount);
  let score = importance.base;
  score += Math.min(recurrence * importance.recurrencePerExtraSource, 45);
  score += Math.min(inDocDup * importance.inDocDuplicateBoost, 16);
  if (opts.clusterSize >= 3) score += importance.clusterBoost;
  score += Math.min(opts.topicRelevance, importance.topicRelevanceCap);
  if (opts.difficulty === "HARD") score += 8;
  else if (opts.difficulty === "MEDIUM") score += 4;
  return Math.round(Math.max(0, Math.min(100, score)));
}