/**
 * Atomic segmentation: detects multiple questions concatenated into a single
 * parsed stem (a known parser defect) and splits them into atomic fragments.
 * NEVER fabricates content — ambiguous fragments are flagged LOW for review.
 */

export interface SegmentFragment {
  text: string;
  positionInSource: number;
  fragmentIndex: number;
  confidence: "HIGH" | "LOW";
  note?: string;
}

export interface SegmentationResult {
  fragments: SegmentFragment[];
  /** Number of extra questions recovered (fragments - 1 when split). */
  mergedCount: number;
  /** Fragments flagged LOW (need review). */
  lowConfidenceCount: number;
}

const QUESTION_WORD =
  "At which|In which|On which|By which|For which|Under which|During which|After which|With which|Through which|To which|Of which|From which|Between which|At what|In what|On what|Which|What|Who|Whom|When|Where|Why|How many|How|Find|Identify|Choose|Select|Calculate|Determine|Number of|Total|Is|Are|Can|Does|Do";

/** Question-word start for boundary splits, e.g. "Which river..." */
const QUESTION_WORD_RE = new RegExp(
  `\\b(?:${QUESTION_WORD})\\b`,
  "i",
);

/** Embedded numbered start, e.g. "2. ", "Q2.", "Question 3.", "(4)". */
const NUMBERED_START_RE =
  /\n?\s*(?:\(?(?:q(?:uestion)?|que)?\s*)?\d{1,3}\s*[.):\]\-–]\s+(?=[A-Z0-9("'`])/;

/**
 * Counts question markers: "?" occurrences plus embedded numbered starts
 * (a numbered start at the very beginning of the text is just the stem's
 * own number and is not a marker).
 */
export function countQuestionMarkers(text: string): number {
  const trimmed = text.trim();
  let count = 0;
  for (const ch of trimmed) {
    if (ch === "?") count++;
  }
  const numbered = new RegExp(NUMBERED_START_RE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = numbered.exec(trimmed)) !== null) {
    if (m.index > 0 && trimmed.slice(0, m.index).trim().length > 0) {
      count++;
    }
  }
  return count;
}

/** True when the text plausibly contains two or more questions. */
export function looksMultiQuestion(text: string): boolean {
  return countQuestionMarkers(text) >= 2;
}

function hasQuestionMarker(text: string): boolean {
  return text.includes("?") || QUESTION_WORD_RE.test(text);
}

interface Boundary {
  index: number;
}

/**
 * Splits a question stem into atomic fragments.
 *
 * Split rules (in order):
 *  1. Embedded numbered starts ("2. ", "Q2.") preceded by a completed
 *     question — never at the very beginning of the text.
 *  2. Question-mark boundaries: "?" followed by whitespace and a
 *     question-word start ("Which", "What", "How many", ...).
 *  3. Confidence HIGH iff every fragment carries a question marker AND the
 *     original text had ≥2 markers; otherwise LOW ("ambiguous split —
 *     review").
 */
export function segmentQuestion(questionText: string): SegmentationResult {
  const text = questionText.trim();
  if (text.length === 0) {
    return {
      fragments: [
        {
          text,
          positionInSource: 0,
          fragmentIndex: 0,
          confidence: "LOW",
          note: "empty text",
        },
      ],
      mergedCount: 0,
      lowConfidenceCount: 1,
    };
  }

  const boundaries: Boundary[] = [];

  // Rule 1: embedded numbered starts.
  const numbered = new RegExp(NUMBERED_START_RE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = numbered.exec(text)) !== null) {
    const before = text.slice(0, m.index).trim();
    // The start must be mid-text (not position 0) and preceded by a
    // completed question ("?" or a question-word start).
    if (before.length > 0 && hasQuestionMarker(before)) {
      boundaries.push({ index: m.index });
    }
  }

  // Rule 2: question-mark boundaries followed by a question-word start.
  const qBoundary = new RegExp(
    `\\?\\s+(?=${QUESTION_WORD})`,
    "gi",
  );
  let qm: RegExpExecArray | null;
  while ((qm = qBoundary.exec(text)) !== null) {
    boundaries.push({ index: qm.index + 1 });
    qBoundary.lastIndex = qm.index + 1;
  }

  if (boundaries.length === 0) {
    const confidence = hasQuestionMarker(text) ? "HIGH" : "LOW";
    return {
      fragments: [
        {
          text,
          positionInSource: 0,
          fragmentIndex: 0,
          confidence,
          note: confidence === "LOW" ? "no question marker" : undefined,
        },
      ],
      mergedCount: 0,
      lowConfidenceCount: confidence === "LOW" ? 1 : 0,
    };
  }

  // Deduplicate and sort boundary indexes.
  const indexes = [...new Set(boundaries.map((b) => b.index))].sort((a, b) => a - b);

  const fragments: string[] = [];
  let start = 0;
  for (const index of indexes) {
    if (index <= start) continue;
    fragments.push(text.slice(start, index).trim());
    start = index;
  }
  fragments.push(text.slice(start).trim());

  // Trim empty fragments produced by adjacent boundaries.
  const clean = fragments.filter((f) => f.length > 0);

  const originalMarkers = countQuestionMarkers(text);
  const results = clean.map((fragmentText, fragmentIndex) => {
    const confidence: "HIGH" | "LOW" =
      originalMarkers >= 2 && hasQuestionMarker(fragmentText) ? "HIGH" : "LOW";
    return {
      text: fragmentText,
      positionInSource: 0,
      fragmentIndex,
      confidence,
      note: confidence === "LOW" ? "ambiguous split — review" : undefined,
    } satisfies SegmentFragment;
  });

  return {
    fragments: results,
    mergedCount: results.length - 1,
    lowConfidenceCount: results.filter((f) => f.confidence === "LOW").length,
  };
}
