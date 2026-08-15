-- Recall 2.0: additive migration.
-- Persistent cycle engine (RecallCycle), scope-aware cycle state
-- (UserQuestionCycleState), verification gate (verificationStatus/optionMeta),
-- subject/exam metadata on sources, conflict provenance on source links,
-- cycle number on sessions/events, and supporting indexes.

-- AlterTable
ALTER TABLE "QuestionRecallEvent" ADD COLUMN "cycleNumber" INTEGER;

-- AlterTable
ALTER TABLE "QuestionSourceLink" ADD COLUMN "conflictInfo" JSONB;
ALTER TABLE "QuestionSourceLink" ADD COLUMN "conflictStatus" TEXT;

-- AlterTable
ALTER TABLE "RecallQuizSession" ADD COLUMN "cycleNumber" INTEGER;
ALTER TABLE "RecallQuizSession" ADD COLUMN "subject" TEXT;

-- CreateTable
CREATE TABLE "RecallCycle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "cycleNumber" INTEGER NOT NULL,
    "subject" TEXT NOT NULL DEFAULT 'ALL',
    "totalEligible" INTEGER NOT NULL DEFAULT 0,
    "seenCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    CONSTRAINT "RecallCycle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserQuestionCycleState" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "cycleNumber" INTEGER NOT NULL DEFAULT 0,
    "lastCycleSeenAt" DATETIME,
    CONSTRAINT "UserQuestionCycleState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserQuestionCycleState_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "RecallQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables (SQLite): add subject/exam/conflictCount to QuestionSource.
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_QuestionSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "cohortDay" INTEGER NOT NULL,
    "uploadFingerprint" TEXT,
    "subject" TEXT,
    "exam" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "progressNote" TEXT,
    "questionCount" INTEGER NOT NULL DEFAULT 0,
    "uniqueCount" INTEGER NOT NULL DEFAULT 0,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "relatedCount" INTEGER NOT NULL DEFAULT 0,
    "parseErrorCount" INTEGER NOT NULL DEFAULT 0,
    "conflictCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "storedFilePath" TEXT,
    "fileSizeBytes" INTEGER,
    "analyzed" BOOLEAN NOT NULL DEFAULT false,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "QuestionSource_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_QuestionSource" ("analyzed", "cohortDay", "createdAt", "duplicateCount", "errorMessage", "fileSizeBytes", "fileType", "filename", "id", "name", "parseErrorCount", "progressNote", "questionCount", "relatedCount", "status", "storedFilePath", "uniqueCount", "updatedAt", "uploadFingerprint", "uploadedAt", "userId") SELECT "analyzed", "cohortDay", "createdAt", "duplicateCount", "errorMessage", "fileSizeBytes", "fileType", "filename", "id", "name", "parseErrorCount", "progressNote", "questionCount", "relatedCount", "status", "storedFilePath", "uniqueCount", "updatedAt", "uploadFingerprint", "uploadedAt", "userId" FROM "QuestionSource";
DROP TABLE "QuestionSource";
ALTER TABLE "new_QuestionSource" RENAME TO "QuestionSource";
CREATE UNIQUE INDEX "QuestionSource_uploadFingerprint_key" ON "QuestionSource"("uploadFingerprint");
CREATE INDEX "QuestionSource_userId_idx" ON "QuestionSource"("userId");
CREATE INDEX "QuestionSource_userId_cohortDay_idx" ON "QuestionSource"("userId", "cohortDay");
CREATE INDEX "QuestionSource_status_idx" ON "QuestionSource"("status");

-- RedefineTables (SQLite): add verification gate fields to RecallQuestion.
CREATE TABLE "new_RecallQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clusterId" TEXT,
    "sourceFingerprint" TEXT NOT NULL,
    "originalText" TEXT NOT NULL,
    "normalizedText" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctAnswerIndex" INTEGER,
    "answerStatus" TEXT NOT NULL DEFAULT 'KNOWN',
    "explanation" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'VERIFIED',
    "verificationUpdatedAt" DATETIME,
    "verificationNote" TEXT,
    "optionMeta" JSONB,
    "topic" TEXT,
    "subtopic" TEXT,
    "tags" JSONB,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "importanceScore" REAL NOT NULL DEFAULT 20,
    "sourceFrequency" INTEGER NOT NULL DEFAULT 1,
    "duplicateOccurrences" INTEGER NOT NULL DEFAULT 1,
    "manualPriority" TEXT NOT NULL DEFAULT 'NORMAL',
    "excluded" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RecallQuestion_clusterId_fkey" FOREIGN KEY ("clusterId") REFERENCES "QuestionCluster" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_RecallQuestion" ("answerStatus", "clusterId", "correctAnswerIndex", "createdAt", "difficulty", "duplicateOccurrences", "excluded", "explanation", "id", "importanceScore", "manualPriority", "normalizedText", "options", "originalText", "sourceFingerprint", "sourceFrequency", "status", "subtopic", "tags", "topic", "updatedAt") SELECT "answerStatus", "clusterId", "correctAnswerIndex", "createdAt", "difficulty", "duplicateOccurrences", "excluded", "explanation", "id", "importanceScore", "manualPriority", "normalizedText", "options", "originalText", "sourceFingerprint", "sourceFrequency", "status", "subtopic", "tags", "topic", "updatedAt" FROM "RecallQuestion";
DROP TABLE "RecallQuestion";
ALTER TABLE "new_RecallQuestion" RENAME TO "RecallQuestion";
CREATE UNIQUE INDEX "RecallQuestion_sourceFingerprint_key" ON "RecallQuestion"("sourceFingerprint");
CREATE INDEX "RecallQuestion_clusterId_idx" ON "RecallQuestion"("clusterId");
CREATE INDEX "RecallQuestion_sourceFingerprint_idx" ON "RecallQuestion"("sourceFingerprint");
CREATE INDEX "RecallQuestion_importanceScore_idx" ON "RecallQuestion"("importanceScore");
CREATE INDEX "RecallQuestion_status_idx" ON "RecallQuestion"("status");
CREATE INDEX "RecallQuestion_manualPriority_idx" ON "RecallQuestion"("manualPriority");
CREATE INDEX "RecallQuestion_verificationStatus_idx" ON "RecallQuestion"("verificationStatus");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- Honest backfill: existing rows carry no new verification data.
-- KNOWN answers are source-verified; UNKNOWN answers need verification.
UPDATE "RecallQuestion" SET "verificationStatus" = 'NEEDS_VERIFICATION'
WHERE "answerStatus" = 'UNKNOWN' AND "verificationStatus" = 'VERIFIED';

-- CreateIndex
CREATE INDEX "RecallCycle_userId_status_idx" ON "RecallCycle"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "RecallCycle_userId_subject_cycleNumber_key" ON "RecallCycle"("userId", "subject", "cycleNumber");

-- CreateIndex
CREATE INDEX "UserQuestionCycleState_userId_subject_idx" ON "UserQuestionCycleState"("userId", "subject");

-- CreateIndex
CREATE INDEX "UserQuestionCycleState_questionId_idx" ON "UserQuestionCycleState"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "UserQuestionCycleState_userId_questionId_subject_key" ON "UserQuestionCycleState"("userId", "questionId", "subject");

-- CreateIndex
CREATE INDEX "QuestionRecallEvent_userId_cycleNumber_idx" ON "QuestionRecallEvent"("userId", "cycleNumber");

-- CreateIndex
CREATE INDEX "QuestionSourceLink_conflictStatus_idx" ON "QuestionSourceLink"("conflictStatus");

-- CreateIndex
CREATE INDEX "RecallQuizSession_userId_cycleNumber_idx" ON "RecallQuizSession"("userId", "cycleNumber");