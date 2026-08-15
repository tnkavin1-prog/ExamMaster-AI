/**
 * Deterministic question parser for daily question-set documents.
 *
 * Recognizes the standard formats found in Indian exam papers:
 *
 *   1. Question text?
 *   A. option   |  (A) option   |  a) option
 *   B. option   |  (B) option   |  b) option
 *   C. option   |  (C) option   |  c) option
 *   D. option   |  (D) option   |  d) option
 *   Answer: B
 *
 *   Q1. Question text ...
 *   (a) option (b) option (c) option (d) option
 *   Ans: d
 *
 *   plus numbered options (1.–4.), solution/explanation blocks, multi-line
 *   stems and "Directions (Q1–5):" group headers.
 */
import type { ParsedQuestion } from "./types";

const LETTER_OPTION = /^\s*\(?\s*([A-Ea-e])\s*\)?\s*[.:)\-–]\s*(.+)$/;
const NUMBERED_OPTION = /^\s*\(?\s*([1-5])\s*\)?\s*[.:)\-–]\s*(.+)$/;
const QUESTION_START =
  /^\s*(?:\(?\s*(?:q(?:uestion)?|que|q\.?)\s*\.?\s*)?(\d{1,4})\s*[.):\]\-–]\s+(.+)$/i;
const DIRECTION_HEADER =
  /^\s*(?:\(?\s*(?:directions?|instructions?)\b[^]*?|\(\s*q\s*\d+\s*[–\-]\s*\d+\s*\))/i;
const ANSWER_LINE =
  /^\s*(?:correct\s+answer|answer\s+key|ans\.?|answer)\s*:?\.?\s*[–\-]?\s*\(?\s*([A-Ea-e1-5])\s*\)?\s*\.?$/i;
const EXPLANATION_START =
  /^\s*(?:explanation|exp\.?|solution|sol\.?|reason|hint|shortcut|trick)\s*[:.\-–]\s*(.*)$/i;

/** Words/heuristics that strongly suggest a numbered line is a question
 * rather than a numbered option. */
const QUESTION_HINT =
  /\b(?:which|what|who|whom|whose|how|why|when|where|find|identify|choose|select|calculate|determine|number of|total|how many|is a|is an|are)\b|\?$/i;

function isQuestionLike(text: string): boolean {
  const t = text.trim();
  if (t.length > 40) return true;
  if (QUESTION_HINT.test(t)) return true;
  return false;
}

/** Clean an option string: strip the label, collapse whitespace, trim. */
function cleanOption(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/** Clean a question stem line. */
function cleanLine(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^\s*(?:question\s*\d+\s*[:.)-]\s*|[Qq]\.?\s*\d+\s*[:.)-]\s*|\d+\s*[:.)-]\s*)$/, "");
}

/**
 * Parse raw document text into questions.
 *
 * The parser is deliberately conservative: anything it cannot classify is
 * appended to the current block rather than dropped, so no question content
 * is lost. Unparseable lines are counted via return value.
 */
export function parseQuestions(rawText: string): {
  questions: ParsedQuestion[];
  ignoredLines: number;
} {
  const lines = rawText.split(/\r?\n/);
  const questions: ParsedQuestion[] = [];
  let ignoredLines = 0;

  let current: ParsedQuestion | null = null as ParsedQuestion | null;
  let buildingOptionIndex = -1; // -1 = not in an option block
  let answerSeen = false;
  let buildingExplanation = false;
  let lastQuestionNumber = 0;

  const pushCurrent = () => {
    if (!current) return;
    const text = cleanLine(current.text);
    const options = current.options.map(cleanOption).filter((o) => o.length > 0);
    if (text.length > 0) {
      questions.push({
        positionInSource: current.positionInSource,
        questionNumber: current.questionNumber,
        text,
        options,
        correctAnswerIndex:
          current.correctAnswerIndex != null &&
          current.correctAnswerIndex >= 0 &&
          current.correctAnswerIndex < options.length
            ? current.correctAnswerIndex
            : null,
        answerText: current.answerText,
        explanation: current.explanation?.trim() || undefined,
      });
    } else {
      ignoredLines += 1;
    }
  };

  const startNewQuestion = (number: number, text: string) => {
    pushCurrent();
    lastQuestionNumber = number;
    current = {
      positionInSource: questions.length + 1,
      questionNumber: number,
      text,
      options: [],
      correctAnswerIndex: null,
    };
    buildingOptionIndex = -1;
    answerSeen = false;
    buildingExplanation = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Direction / instruction group headers are recognized structure, not
    // parse errors (they do not indicate malformed question content).
    if (DIRECTION_HEADER.test(line) && !current) {
      continue;
    }

    // Answer line.
    const answerMatch = line.match(ANSWER_LINE);
    if (answerMatch && current) {
      const token = answerMatch[1].toUpperCase();
      const idx = /^[A-E]$/.test(token)
        ? token.charCodeAt(0) - 65
        : Number(token) - 1;
      if (idx >= 0 && idx <= 4) {
        current.correctAnswerIndex = idx;
        current.answerText = token.toLowerCase();
        answerSeen = true;
        buildingExplanation = false;
        buildingOptionIndex = -1;
      }
      continue;
    }

    // Explanation / solution block.
    const explMatch = line.match(EXPLANATION_START);
    if (explMatch && current) {
      buildingExplanation = true;
      buildingOptionIndex = -1;
      current.explanation = (current.explanation ? current.explanation + "\n" : "") + explMatch[1];
      continue;
    }
    if (buildingExplanation && current) {
      current.explanation = (current.explanation ? current.explanation + "\n" : "") + line;
      continue;
    }

    // Inline options on one line: "a. 54  b. 56  c. 64  d. 72",
    // "(a) Na  (b) S  (c) So  (d) N" or "A) x B) y ..." (2+ markers).
    // Marker shapes: parenthesized "(a) " / "(1) " (optional extra separator)
    // or bare letter/number with required separator "a." / "A)" / "1. ".
    // NOTE: non-capturing groups so String.split does not inject labels.
    const inlineMarkerRe =
      /\(\s*(?:[A-Ea-e]|\d{1,2})\s*\)\s*[.:\-–]?\s*|(?:[A-Ea-e]|\d{1,2})[.:)\-–]\s*/g;
    if (current && !answerSeen && !buildingExplanation) {
      const markers = line.match(inlineMarkerRe);
      if (
        markers &&
        markers.length >= 2 &&
        /^\s*(?:\(\s*(?:[A-Ea-e]|\d{1,2})\s*\)\s*[.:\-–]?\s*|(?:[A-Ea-e]|\d{1,2})[.:)\-–]\s*)\S/.test(line)
      ) {
        const parts = line
          .split(inlineMarkerRe)
          .map((s) => s.trim())
          .filter((s) => s.length > 0);
        // Guard: a stem line like "2. What speed? B. If distance…" must not
        // be mistaken for inline options.
        if (parts.length >= 2 && !isQuestionLike(parts[0])) {
          if (!current.options.length) buildingOptionIndex = 0;
          current.options.push(...parts);
          buildingOptionIndex = current.options.length - 1;
          continue;
        }
      }
    }

    // Letter options: A. / a) / (A) / a.
    const letterMatch = line.match(LETTER_OPTION);
    if (letterMatch && current) {
      const letter = letterMatch[1].toUpperCase();
      const idx = letter.charCodeAt(0) - 65;
      if (idx <= 4) {
        if (current.options.length === 0) buildingOptionIndex = 0;
        else buildingOptionIndex = current.options.length;
        current.options.push(letterMatch[2]);
        answerSeen = false;
        continue;
      }
    }

    // Numbered lines: question start vs numbered option.
    const numMatch = line.match(QUESTION_START);
    if (numMatch) {
      const number = Number(numMatch[1]);
      const text = numMatch[2];
      const inOptionBlock =
        current != null && (buildingOptionIndex >= 0 || current.options.length > 0);
      const isOption =
        number <= 4 &&
        current != null &&
        // after a b c options of the current question, small numbers are options
        (inOptionBlock ||
          (!answerSeen && !current.options.length && number <= lastQuestionNumber)) &&
        !isQuestionLike(text);
      if (isOption && current) {
        if (!current.options.length) buildingOptionIndex = 0;
        else buildingOptionIndex = current.options.length;
        current.options.push(text);
        answerSeen = false;
        continue;
      }
      startNewQuestion(number, text);
      continue;
    }

    // Bare question stem (no number prefix) with no open block: many real
    // papers omit question numbers entirely, so a clearly question-shaped
    // line starts a block instead of being dropped.
    if (!current && line.length <= 80 && QUESTION_HINT.test(line)) {
      startNewQuestion(0, line);
      continue;
    }

    // Continuation: append to explanation / last option / stem.
    if (current) {
      if (current.explanation && buildingExplanation) {
        current.explanation += "\n" + line;
      } else if (buildingOptionIndex >= 0 && current.options.length > 0) {
        current.options[buildingOptionIndex] += " " + line;
      } else {
        current.text = (current.text ? current.text + " " : "") + line;
      }
      continue;
    }
    // No open block: count only question-shaped junk as a parse error;
    // plain prose/title lines are harmless noise.
    if (QUESTION_HINT.test(line) || LETTER_OPTION.test(line) || QUESTION_START.test(line)) {
      ignoredLines += 1;
    }
  }

  pushCurrent();
  // Remove questions without any recognizable content.
  questions.forEach((q, i) => {
    (q as ParsedQuestion).positionInSource = i + 1;
  });
  return { questions, ignoredLines };
}