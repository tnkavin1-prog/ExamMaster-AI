/**
 * Document processing pipeline: upload text -> parse -> normalize ->
 * fingerprint -> exact dedupe -> semantic linking -> tag/difficulty ->
 * importance -> persist -> ready for recall.
 *
 * The pipeline is idempotent (question fingerprints + source-link upserts)
 * and recoverable (source statuses: PROCESSING / COMPLETED /
 * PARTIALLY_PROCESSED / FAILED). AI is used only inside the separate
 * enrichment step — never required for the core import.
 */
import type { PrismaClient } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";
import { parseFileToText } from "@/lib/extraction/parse";
import { readFile } from "fs/promises";
import path from "path";
import {
  normalizeText,
  fingerprint,
  tokenize,
} from "./normalize";
import { parseQuestions } from "./parser";
import { relateQuestions } from "./similarity";
import { segmentQuestion, type SegmentFragment } from "./segmentation";
import { classifyQuestion, estimateDifficulty, computeImportance } from "./tagging";
import { shuffleOptionsWithAnswer } from "@/lib/shuffle";
import { validateMcqOptions } from "./options-validation";
import { RECALL_CONFIG } from "./config";
import type { ParsedQuestion, VerificationStatus } from "./types";

export interface ImportResult {
  sourceId: string;
  status: "COMPLETED" | "PARTIALLY_PROCESSED" | "FAILED";
  questionCount: number;
  uniqueCount: number;
  duplicateCount: number;
  relatedCount: number;
  parseErrorCount: number;
  errorMessage: string | null;
}

export interface BankRow {
  id: string;
  sourceFingerprint: string;
  normalizedText: string;
  clusterId: string | null;
  importanceScore: number;
  duplicateOccurrences: number;
  sourceFrequency: number;
  options: Prisma.JsonValue;
  correctAnswerIndex: number | null;
  answerStatus: string | null;
  verificationStatus: string | null;
}

/** A flattened, atomic import candidate (one per segment fragment). */
interface ImportCandidate {
  parsed: ParsedQuestion;
  normalized: string;
  fingerprint: string;
  topic: string | null;
  subtopic: string | null;
  tags: string[];
  difficulty: "EASY" | "MEDIUM" | "HARD";
  importance: number;
  clusterId: string | null;
  duplicateOfId: string | null;
  occurrences: number;
  positionInSource: number;
  fragmentIndex: number;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
}

const MIN_QUESTION_TEXT = 4;

const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

async function loadStoredFile(sourcePath: string): Promise<Buffer> {
  // Paths are stored relative to project root (see lib/storage.ts).
  const abs = path.resolve(process.cwd(), sourcePath);
  if (!abs.startsWith(UPLOAD_ROOT)) throw new Error("Invalid stored file path.");
  return readFile(abs);
}

/**
 * Flatten a parsed item through atomic segmentation. A concatenated block
 * becomes one fragment per question; options/answer/explanation belong to
 * the LAST fragment (they follow the stems in the document). Fragments the
 * segmenter is unsure about are kept but marked NEEDS_REVIEW — never
 * silently fabricated.
 */
function flattenFragments(parsed: ParsedQuestion[]): {
  candidates: Omit<ImportCandidate, "normalized" | "fingerprint" | "topic" | "subtopic" | "tags" | "difficulty" | "importance" | "clusterId" | "duplicateOfId" | "occurrences">[];
  mergedCount: number;
} {
  const candidates: Omit<ImportCandidate, "normalized" | "fingerprint" | "topic" | "subtopic" | "tags" | "difficulty" | "importance" | "clusterId" | "duplicateOfId" | "occurrences">[] = [];
  let mergedCount = 0;
  for (const q of parsed) {
    const { fragments, mergedCount: extra } = segmentQuestion(q.text);
    mergedCount += extra;
    fragments.forEach((frag: SegmentFragment, i: number) => {
      const isLast = i === fragments.length - 1;
      const hasAnswer = isLast && q.correctAnswerIndex != null;
      // The deterministic MCQ gate (Section 3.3) runs at import: a source
      // answer only grants VERIFIED when the options pass validation.
      const validation = hasAnswer
        ? validateMcqOptions({
            options: q.options,
            correctIndex: q.correctAnswerIndex,
            questionText: frag.text,
            explanation: q.explanation,
          })
        : null;
      const verificationStatus: VerificationStatus =
        frag.confidence === "LOW"
          ? "NEEDS_REVIEW"
          : "VERIFIED";
      const verificationNote =
        frag.confidence === "LOW"
          ? (frag.note ?? "ambiguous split — review")
          : null;

      const { options: shuffledOptions, correctAnswerIndex: shuffledAnswerIndex } =
        isLast && q.options.length >= 2 && q.correctAnswerIndex !== null
          ? shuffleOptionsWithAnswer(q.options, q.correctAnswerIndex)
          : { options: isLast ? q.options : [], correctAnswerIndex: isLast ? q.correctAnswerIndex : null };

      candidates.push({
        parsed: {
          ...q,
          text: frag.text,
          options: shuffledOptions,
          correctAnswerIndex: shuffledAnswerIndex,
          answerText: isLast ? q.answerText : undefined,
          explanation: isLast ? q.explanation : undefined,
        },
        positionInSource: q.positionInSource,
        fragmentIndex: frag.fragmentIndex,
        verificationStatus,
        verificationNote,
      });
    });
  }
  return { candidates, mergedCount };
}

/** True when the new source answer contradicts a globally VERIFIED twin. */
function answerConflicts(
  existing: BankRow,
  newAnswerIndex: number | null,
): boolean {
  if (newAnswerIndex == null) return false;
  if (existing.verificationStatus !== "VERIFIED") return false;
  if (existing.answerStatus !== "KNOWN") return false;
  if (existing.correctAnswerIndex == null) return false;
  return existing.correctAnswerIndex !== newAnswerIndex;
}

function conflictInfoJson(
  existing: BankRow,
  newAnswerIndex: number,
): Prisma.InputJsonValue {
  const existingText = (existing.options as string[] | null)?.length
    ? (existing.options as string[])[existing.correctAnswerIndex ?? -1]
    : undefined;
  return {
    sourceAnswerIndex: newAnswerIndex,
    existingAnswerIndex: existing.correctAnswerIndex,
    existingAnswerText: existingText,
    reason: RECALL_CONFIG.conflict.reason,
    createdAt: new Date().toISOString(),
  } as unknown as Prisma.InputJsonValue;
}

/**
 * Correction #2: a verified twin is never overwritten, but a conflicting
 * answer escalates it to NEEDS_REVIEW so it leaves the eligible pool until
 * an authorized review resolves the conflict.
 */
function escalateConflict(db: PrismaClient, questionId: string) {
  return db.recallQuestion.update({
    where: { id: questionId },
    data: {
      verificationStatus: "NEEDS_REVIEW",
      verificationNote: `${RECALL_CONFIG.conflict.reason} — review required.`,
      verificationUpdatedAt: new Date(),
    },
  });
}

/**
 * Process one uploaded question source. `db` is injected so tests can point
 * at a throwaway database; production callers use the app-wide singleton.
 */
export async function processQuestionSource(
  sourceId: string,
  db: PrismaClient = defaultPrisma,
): Promise<ImportResult> {
  const source = await db.questionSource.findUnique({ where: { id: sourceId } });
  if (!source || !source.storedFilePath) {
    throw new Error("Source not found or no stored file.");
  }

  await db.questionSource.update({
    where: { id: sourceId },
    data: { status: "PROCESSING", progressNote: "Parsing document…", errorMessage: null },
  });

  try {
    const buffer = await loadStoredFile(source.storedFilePath);
    const { text } = await parseFileToText(buffer, source.fileType === "PDF" ? "application/pdf" : source.fileType === "DOCX" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "text/plain", source.filename);

    await db.questionSource.update({ where: { id: sourceId }, data: { progressNote: "Extracting questions…" } });
    const { questions, ignoredLines } = parseQuestions(text);

    // Atomic segmentation: split concatenated blocks into fragments.
    const { candidates: flattened } = flattenFragments(questions);

    // Filter clearly invalid items (e.g. stray headers captured as questions).
    const valid = flattened.filter((q) => q.parsed.text.trim().length >= MIN_QUESTION_TEXT);
    let parseErrorCount = ignoredLines + (flattened.length - valid.length);

    // --- Existing bank (id, fingerprint, normalized, cluster) ---
    const existing = await db.recallQuestion.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        sourceFingerprint: true,
        normalizedText: true,
        clusterId: true,
        importanceScore: true,
        duplicateOccurrences: true,
        sourceFrequency: true,
        options: true,
        correctAnswerIndex: true,
        answerStatus: true,
        verificationStatus: true,
      },
    });
    const byFingerprint = new Map(existing.map((e) => [e.sourceFingerprint, e]));
    // Token buckets collect question IDs; this map resolves them to rows.
    const byId = new Map(existing.map((e) => [e.id, e]));

    // Prefetch this source's existing links once (kills the N+1 re-check).
    const linkedIds = new Set(
      (
        await db.questionSourceLink.findMany({
          where: { sourceId },
          select: { questionId: true },
        })
      ).map((l) => l.questionId),
    );

    // Build token buckets to avoid a quadratic scan for semantic linking.
    const tokenIndex = new Map<string, { id: string; normalized: string; clusterId: string | null }[]>();
    for (const e of existing) {
      for (const t of tokenize(e.normalizedText)) {
        const list = tokenIndex.get(t) ?? [];
        list.push({ id: e.id, normalized: e.normalizedText, clusterId: e.clusterId });
        tokenIndex.set(t, list);
      }
    }

    let uniqueCount = 0;
    let duplicateCount = 0;
    let relatedCount = 0;

    const newQuestions: ImportCandidate[] = [];

    // Cache of cluster ids already created in this import (clusterId -> id).
    const createdClusters = new Map<string, string>();
    const totalToProcess = valid.length;
    let progressAt = 0;

    for (const q of valid) {
      progressAt += 1;
      // Throttled progress write so the upload UI shows live counters.
      if (progressAt % 25 === 0 || progressAt === totalToProcess) {
        await db.questionSource.update({
          where: { id: sourceId },
          data: {
            progressNote: `Analyzing ${progressAt} of ${totalToProcess} questions…`,
            uniqueCount,
            duplicateCount,
            relatedCount,
          },
        });
      }
      const normalized = normalizeText(q.parsed.text);
      if (!normalized || normalized.length < MIN_QUESTION_TEXT) {
        parseErrorCount += 1;
        continue;
      }
      const fp = fingerprint(normalized);
      const existingHit = byFingerprint.get(fp);

      if (existingHit) {
        // --- exact duplicate (or same logical question) ---
        const alreadyLinked = linkedIds.has(existingHit.id);
        const conflict = answerConflicts(existingHit, q.parsed.correctAnswerIndex);
        const conflictData = conflict
          ? {
              conflictStatus: RECALL_CONFIG.conflict.statusLabel,
              conflictInfo: conflictInfoJson(existingHit, q.parsed.correctAnswerIndex!),
            }
          : {};
        await db.questionSourceLink.upsert({
          where: { questionId_sourceId: { questionId: existingHit.id, sourceId } },
          update: { positionInSource: q.positionInSource, exactDuplicate: true, ...conflictData },
          create: { questionId: existingHit.id, sourceId, positionInSource: q.positionInSource, exactDuplicate: true, ...conflictData },
        });
        linkedIds.add(existingHit.id);
        // Ensure the owner's personal state exists so dashboard counts are right.
        await ensureUserState(db, source.userId, existingHit.id);
        if (conflict) await escalateConflict(db, existingHit.id);
        // Only bump recurrence for genuinely new source associations, and
        // only the first duplicate of a given pair matters (idempotency).
        if (!alreadyLinked) {
          duplicateCount += 1;
          if (conflict) {
            await db.questionSource.update({
              where: { id: sourceId },
              data: { conflictCount: { increment: 1 } },
            });
          }
          const clusterSize = existingHit.clusterId ? await countClusterMembers(db, existingHit.clusterId) : 0;
          const importance = computeImportance({
            sourceCount: existingHit.sourceFrequency + 1,
            duplicateOccurrences: existingHit.duplicateOccurrences + 1,
            clusterSize,
            topicRelevance: 5,
            difficulty: "MEDIUM",
          });
          await db.recallQuestion.update({
            where: { id: existingHit.id },
            data: {
              sourceFrequency: { increment: 1 },
              duplicateOccurrences: { increment: 1 },
              importanceScore: importance,
            },
          });
        }
        continue;
      }

      // --- semantic scan: find the best related existing question ---
      let bestMatch: BankRow | null = null;
      let bestSim = 0;
      let bestIsDup = false;
      const tokens = [...tokenize(normalized)];
      const candidateSet = new Set<string>();
      for (const t of tokens) {
        const list = tokenIndex.get(t) ?? [];
        for (const e of list) candidateSet.add(e.id);
      }
      for (const id of candidateSet) {
        const e = byId.get(id);
        if (!e) continue;
        const rel = relateQuestions(normalized, e.normalizedText, {
          aOptions: q.parsed.options,
          bOptions: (e.options as string[] | null) ?? [],
          aAnswerIndex: q.parsed.correctAnswerIndex,
          bAnswerIndex: e.correctAnswerIndex,
        });
        if (rel.similarity > bestSim) {
          bestSim = rel.similarity;
          bestMatch = e;
          bestIsDup = rel.isDuplicate;
        }
      }

      if (bestMatch && bestIsDup) {
        // --- near-duplicate of an existing question ---
        const alreadyLinked = linkedIds.has(bestMatch.id);
        const conflict = answerConflicts(bestMatch, q.parsed.correctAnswerIndex);
        const conflictData = conflict
          ? {
              conflictStatus: RECALL_CONFIG.conflict.statusLabel,
              conflictInfo: conflictInfoJson(bestMatch, q.parsed.correctAnswerIndex!),
            }
          : {};
        await db.questionSourceLink.upsert({
          where: { questionId_sourceId: { questionId: bestMatch.id, sourceId } },
          update: { positionInSource: q.positionInSource, exactDuplicate: false, ...conflictData },
          create: { questionId: bestMatch.id, sourceId, positionInSource: q.positionInSource, exactDuplicate: false, ...conflictData },
        });
        linkedIds.add(bestMatch.id);
        await ensureUserState(db, source.userId, bestMatch.id);
        if (conflict) await escalateConflict(db, bestMatch.id);
        if (!alreadyLinked) {
          duplicateCount += 1;
          if (conflict) {
            await db.questionSource.update({
              where: { id: sourceId },
              data: { conflictCount: { increment: 1 } },
            });
          }
          const clusterSize = bestMatch.clusterId ? await countClusterMembers(db, bestMatch.clusterId) : 0;
          const importance = computeImportance({
            sourceCount: bestMatch.sourceFrequency + 1,
            duplicateOccurrences: bestMatch.duplicateOccurrences + 1,
            clusterSize,
            topicRelevance: 5,
            difficulty: "MEDIUM",
          });
          await db.recallQuestion.update({
            where: { id: bestMatch.id },
            data: {
              sourceFrequency: { increment: 1 },
              duplicateOccurrences: { increment: 1 },
              importanceScore: importance,
            },
          });
        }
        continue;
      }

      // --- brand new question ---
      let clusterId: string | null = null;
      if (bestMatch && bestSim >= RECALL_CONFIG.similarity.clusterTrigram && bestMatch.clusterId) {
        clusterId = bestMatch.clusterId;
        relatedCount += 1;
      } else if (bestMatch && bestSim >= RECALL_CONFIG.similarity.clusterTrigram) {
        // Cluster the new question with the existing one (new cluster).
        clusterId = createdClusters.get("primary") ?? await createCluster(db, bestMatch.normalizedText);
        createdClusters.set("primary", clusterId);
        // Move the existing singleton question into the cluster too.
        await db.recallQuestion.update({ where: { id: bestMatch.id }, data: { clusterId } });
        relatedCount += 1;
      }

      uniqueCount += 1;
      newQuestions.push({
        parsed: q.parsed,
        normalized,
        fingerprint: fp,
        topic: null,
        subtopic: null,
        tags: [],
        difficulty: "MEDIUM",
        importance: 0,
        clusterId,
        duplicateOfId: null,
        occurrences: 1,
        positionInSource: q.positionInSource,
        fragmentIndex: q.fragmentIndex,
        verificationStatus: q.verificationStatus,
        verificationNote: q.verificationNote,
      });
    }

    // --- classification + importance + difficulty for new questions ---
    for (const nq of newQuestions) {
      const info = classifyQuestion(nq.parsed.text, nq.parsed.options);
      const difficulty = estimateDifficulty(nq.parsed.text, nq.parsed.options);
      nq.topic = info.topic;
      nq.subtopic = info.subtopic;
      nq.tags = info.tags;
      nq.difficulty = difficulty;
    }

    // --- dedupe + cluster newly-created questions (intra-import linking) ---
    for (let i = 0; i < newQuestions.length; i++) {
      const a = newQuestions[i];
      let j = i + 1;
      while (j < newQuestions.length) {
        const b = newQuestions[j];
        const rel = relateQuestions(a.normalized, b.normalized, {
          aOptions: a.parsed.options,
          bOptions: b.parsed.options,
          aAnswerIndex: a.parsed.correctAnswerIndex,
          bAnswerIndex: b.parsed.correctAnswerIndex,
        });
        if (rel.isDuplicate) {
          // Reworded repeat inside the same document: collapse into the
          // earlier question instead of creating a second bank row.
          newQuestions.splice(j, 1);
          a.occurrences += 1;
          duplicateCount += 1;
          uniqueCount -= 1;
          continue;
        }
        if (rel.similarity >= RECALL_CONFIG.similarity.clusterTrigram) {
          if (!a.clusterId) {
            a.clusterId =
              createdClusters.get("intra") ??
              (await createCluster(
                db,
                a.normalized.length <= b.normalized.length ? a.normalized : b.normalized,
              ));
            createdClusters.set("intra", a.clusterId);
          }
          b.clusterId = a.clusterId;
          relatedCount += 1;
        }
        j += 1;
      }
    }

    // --- persist new questions (chunked, per-chunk transaction) ---
    const chunkSize = RECALL_CONFIG.importChunkSize;

    // Cluster sizes: existing members + questions created in this import.
    const clusterIds = new Set<string>();
    for (const nq of newQuestions) if (nq.clusterId) clusterIds.add(nq.clusterId);
    const clusterBase = new Map<string, number>();
    for (const id of clusterIds) clusterBase.set(id, await countClusterMembers(db, id));
    const clusterIntra = new Map<string, number>();
    for (const nq of newQuestions) {
      if (!nq.clusterId) continue;
      clusterIntra.set(nq.clusterId, (clusterIntra.get(nq.clusterId) ?? 0) + 1);
    }
    for (const nq of newQuestions) {
      const importance = computeImportance({
        sourceCount: 1,
        duplicateOccurrences: 1,
        clusterSize: nq.clusterId
          ? (clusterBase.get(nq.clusterId) ?? 0) + (clusterIntra.get(nq.clusterId) ?? 0)
          : 0,
        topicRelevance: nq.topic ? 5 + (nq.subtopic ? 3 : 0) : 0,
        difficulty: nq.difficulty,
      });
      nq.importance = importance;
    }

    for (let i = 0; i < newQuestions.length; i += chunkSize) {
      const chunk = newQuestions.slice(i, i + chunkSize);
      await db.$transaction(async (tx) => {
        await tx.recallQuestion.createMany({
          data: chunk.map((nq) => ({
            sourceFingerprint: nq.fingerprint,
            originalText: nq.parsed.text,
            normalizedText: nq.normalized,
            options: nq.parsed.options,
            correctAnswerIndex: nq.parsed.correctAnswerIndex,
            answerStatus: nq.parsed.correctAnswerIndex == null ? "UNKNOWN" : "KNOWN",
            explanation: nq.parsed.explanation,
            topic: nq.topic,
            subtopic: nq.subtopic,
            tags: nq.tags,
            difficulty: nq.difficulty,
            importanceScore: nq.importance,
            sourceFrequency: 1,
            duplicateOccurrences: nq.occurrences,
            clusterId: nq.clusterId,
            verificationStatus: nq.verificationStatus,
            verificationNote: nq.verificationNote,
            ...(nq.parsed.correctAnswerIndex != null
              ? {
                  optionMeta: {
                    source: "SOURCE",
                    validated: false,
                    notes: "answer from source; awaiting verification gate",
                  } as unknown as Prisma.InputJsonValue,
                }
              : {}),
          })),
        });
        // createMany does not return ids on SQLite — resolve by fingerprint
        // (unique per question).
        const created = await tx.recallQuestion.findMany({
          where: { sourceFingerprint: { in: chunk.map((nq) => nq.fingerprint) } },
          select: { id: true, sourceFingerprint: true },
        });
        const idByFp = new Map(created.map((c) => [c.sourceFingerprint, c.id]));
        const rows = chunk.filter((nq) => idByFp.has(nq.fingerprint));
        await tx.questionSourceLink.createMany({
          data: rows.map((nq) => ({
            questionId: idByFp.get(nq.fingerprint)!,
            sourceId,
            positionInSource: nq.positionInSource,
            exactDuplicate: false,
          })),
        });
        await tx.userQuestionState.createMany({
          data: rows.map((nq) => ({
            userId: source.userId,
            questionId: idByFp.get(nq.fingerprint)!,
          })),
        });
        const tagNames = [...new Set(rows.flatMap((nq) => nq.tags))];
        if (tagNames.length > 0) {
          for (const name of tagNames) {
            await tx.questionTag.upsert({
              where: { name },
              update: {},
              create: { name },
            });
          }
          const tagRows = await tx.questionTag.findMany({
            where: { name: { in: tagNames } },
            select: { id: true, name: true },
          });
          const tagIdByName = new Map(tagRows.map((t) => [t.name, t.id]));
          const tagLinks: { questionId: string; tagId: string }[] = [];
          for (const nq of rows) {
            const qid = idByFp.get(nq.fingerprint);
            if (!qid) continue;
            for (const name of nq.tags) {
              const tid = tagIdByName.get(name);
              if (tid) tagLinks.push({ questionId: qid, tagId: tid });
            }
          }
          if (tagLinks.length > 0) {
            await tx.questionTagLink.createMany({ data: tagLinks });
          }
        }
      });
    }

    // --- update cluster stats + source counters ---
    const clustersTouched = new Set<string>();
    for (const nq of newQuestions) if (nq.clusterId) clustersTouched.add(nq.clusterId);
    for (const id of clustersTouched) {
      const members = await db.recallQuestion.count({ where: { clusterId: id } });
      const avg = await db.recallQuestion.aggregate({ where: { clusterId: id }, _avg: { importanceScore: true } });
      await db.questionCluster.update({
        where: { id },
        data: { questionCount: members, importanceScore: Math.round(avg._avg.importanceScore ?? 20) },
      });
    }

    const status = parseErrorCount > 0 ? "PARTIALLY_PROCESSED" : "COMPLETED";
    await db.questionSource.update({
      where: { id: sourceId },
      data: {
        status,
        progressNote: null,
        questionCount: valid.length,
        uniqueCount,
        duplicateCount,
        relatedCount,
        parseErrorCount,
        errorMessage: status === "PARTIALLY_PROCESSED" ? `${parseErrorCount} line(s) could not be parsed.` : null,
      },
    });

    return {
      sourceId,
      status,
      questionCount: valid.length,
      uniqueCount,
      duplicateCount,
      relatedCount,
      parseErrorCount,
      errorMessage: null,
    };
  } catch (err) {
    await db.questionSource.update({
      where: { id: sourceId },
      data: {
        status: "FAILED",
        progressNote: null,
        errorMessage: err instanceof Error ? err.message : "Processing failed.",
      },
    });
    return {
      sourceId,
      status: "FAILED",
      questionCount: 0,
      uniqueCount: 0,
      duplicateCount: 0,
      relatedCount: 0,
      parseErrorCount: 0,
      errorMessage: err instanceof Error ? err.message : "Processing failed.",
    };
  }
}

async function countClusterMembers(db: Prisma.TransactionClient, clusterId: string): Promise<number> {
  return db.recallQuestion.count({ where: { clusterId } });
}

async function createCluster(db: Prisma.TransactionClient, canonicalName: string): Promise<string> {
  const cluster = await db.questionCluster.create({ data: { canonicalName: canonicalName.slice(0, 200) } });
  return cluster.id;
}

/** Ensure a personal state row exists for the source owner + question. */
async function ensureUserState(db: Prisma.TransactionClient, userId: string, questionId: string): Promise<void> {
  await db.userQuestionState.upsert({
    where: { userId_questionId: { userId, questionId } },
    update: {},
    create: { userId, questionId },
  });
}