-- CreateTable
CREATE TABLE "QuestionSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "cohortDay" INTEGER NOT NULL,
    "uploadFingerprint" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "progressNote" TEXT,
    "questionCount" INTEGER NOT NULL DEFAULT 0,
    "uniqueCount" INTEGER NOT NULL DEFAULT 0,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "relatedCount" INTEGER NOT NULL DEFAULT 0,
    "parseErrorCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "storedFilePath" TEXT,
    "fileSizeBytes" INTEGER,
    "analyzed" BOOLEAN NOT NULL DEFAULT false,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "QuestionSource_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecallQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clusterId" TEXT,
    "sourceFingerprint" TEXT NOT NULL,
    "originalText" TEXT NOT NULL,
    "normalizedText" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctAnswerIndex" INTEGER,
    "answerStatus" TEXT NOT NULL DEFAULT 'KNOWN',
    "explanation" TEXT,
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

-- CreateTable
CREATE TABLE "QuestionCluster" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "canonicalName" TEXT NOT NULL,
    "topic" TEXT,
    "importanceScore" REAL NOT NULL DEFAULT 20,
    "questionCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "QuestionTag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "QuestionTagLink" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    CONSTRAINT "QuestionTagLink_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "RecallQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuestionTagLink_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "QuestionTag" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "QuestionSourceLink" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "positionInSource" INTEGER,
    "exactDuplicate" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "QuestionSourceLink_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "RecallQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuestionSourceLink_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "QuestionSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserQuestionState" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "timesSeen" INTEGER NOT NULL DEFAULT 0,
    "timesCorrect" INTEGER NOT NULL DEFAULT 0,
    "timesIncorrect" INTEGER NOT NULL DEFAULT 0,
    "timesSkipped" INTEGER NOT NULL DEFAULT 0,
    "firstSeenAt" DATETIME,
    "lastSeenAt" DATETIME,
    "lastCorrectAt" DATETIME,
    "lastIncorrectAt" DATETIME,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "incorrectStreak" INTEGER NOT NULL DEFAULT 0,
    "averageResponseMs" INTEGER NOT NULL DEFAULT 0,
    "easeFactor" REAL NOT NULL DEFAULT 2.5,
    "currentIntervalDays" INTEGER NOT NULL DEFAULT 0,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "nextDueAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "state" TEXT NOT NULL DEFAULT 'UNSEEN',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserQuestionState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserQuestionState_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "RecallQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "QuestionRecallEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "sessionId" TEXT,
    "sourceCohort" INTEGER,
    "presentedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" DATETIME,
    "isCorrect" BOOLEAN,
    "skipped" BOOLEAN NOT NULL DEFAULT false,
    "selectedIndex" INTEGER,
    "responseTimeMs" INTEGER,
    CONSTRAINT "QuestionRecallEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuestionRecallEvent_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "RecallQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuestionRecallEvent_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "RecallQuizSession" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecallQuizSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "quizSize" INTEGER NOT NULL,
    "cohortCutoff" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "incorrectCount" INTEGER NOT NULL DEFAULT 0,
    "skippedCount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "RecallQuizSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecallQuizSessionQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "sourceId" TEXT,
    "position" INTEGER NOT NULL,
    "selectedIndex" INTEGER,
    "isCorrect" BOOLEAN,
    "skipped" BOOLEAN NOT NULL DEFAULT false,
    "markedForReview" BOOLEAN NOT NULL DEFAULT false,
    "presentedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" DATETIME,
    CONSTRAINT "RecallQuizSessionQuestion_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "RecallQuizSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RecallQuizSessionQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "RecallQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RecallQuizSessionQuestion_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "QuestionSource" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "QuestionSource_uploadFingerprint_key" ON "QuestionSource"("uploadFingerprint");

-- CreateIndex
CREATE INDEX "QuestionSource_userId_idx" ON "QuestionSource"("userId");

-- CreateIndex
CREATE INDEX "QuestionSource_userId_cohortDay_idx" ON "QuestionSource"("userId", "cohortDay");

-- CreateIndex
CREATE INDEX "QuestionSource_status_idx" ON "QuestionSource"("status");

-- CreateIndex
CREATE UNIQUE INDEX "RecallQuestion_sourceFingerprint_key" ON "RecallQuestion"("sourceFingerprint");

-- CreateIndex
CREATE INDEX "RecallQuestion_clusterId_idx" ON "RecallQuestion"("clusterId");

-- CreateIndex
CREATE INDEX "RecallQuestion_sourceFingerprint_idx" ON "RecallQuestion"("sourceFingerprint");

-- CreateIndex
CREATE INDEX "RecallQuestion_importanceScore_idx" ON "RecallQuestion"("importanceScore");

-- CreateIndex
CREATE INDEX "RecallQuestion_status_idx" ON "RecallQuestion"("status");

-- CreateIndex
CREATE INDEX "RecallQuestion_manualPriority_idx" ON "RecallQuestion"("manualPriority");

-- CreateIndex
CREATE INDEX "QuestionCluster_topic_idx" ON "QuestionCluster"("topic");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionTag_name_key" ON "QuestionTag"("name");

-- CreateIndex
CREATE INDEX "QuestionTag_name_idx" ON "QuestionTag"("name");

-- CreateIndex
CREATE INDEX "QuestionTagLink_tagId_idx" ON "QuestionTagLink"("tagId");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionTagLink_questionId_tagId_key" ON "QuestionTagLink"("questionId", "tagId");

-- CreateIndex
CREATE INDEX "QuestionSourceLink_sourceId_idx" ON "QuestionSourceLink"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionSourceLink_questionId_sourceId_key" ON "QuestionSourceLink"("questionId", "sourceId");

-- CreateIndex
CREATE INDEX "UserQuestionState_userId_idx" ON "UserQuestionState"("userId");

-- CreateIndex
CREATE INDEX "UserQuestionState_userId_state_idx" ON "UserQuestionState"("userId", "state");

-- CreateIndex
CREATE INDEX "UserQuestionState_userId_nextDueAt_idx" ON "UserQuestionState"("userId", "nextDueAt");

-- CreateIndex
CREATE INDEX "UserQuestionState_questionId_idx" ON "UserQuestionState"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "UserQuestionState_userId_questionId_key" ON "UserQuestionState"("userId", "questionId");

-- CreateIndex
CREATE INDEX "QuestionRecallEvent_userId_idx" ON "QuestionRecallEvent"("userId");

-- CreateIndex
CREATE INDEX "QuestionRecallEvent_userId_questionId_idx" ON "QuestionRecallEvent"("userId", "questionId");

-- CreateIndex
CREATE INDEX "QuestionRecallEvent_userId_presentedAt_idx" ON "QuestionRecallEvent"("userId", "presentedAt");

-- CreateIndex
CREATE INDEX "QuestionRecallEvent_sessionId_idx" ON "QuestionRecallEvent"("sessionId");

-- CreateIndex
CREATE INDEX "RecallQuizSession_userId_idx" ON "RecallQuizSession"("userId");

-- CreateIndex
CREATE INDEX "RecallQuizSession_userId_status_idx" ON "RecallQuizSession"("userId", "status");

-- CreateIndex
CREATE INDEX "RecallQuizSession_userId_startedAt_idx" ON "RecallQuizSession"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "RecallQuizSessionQuestion_sessionId_idx" ON "RecallQuizSessionQuestion"("sessionId");

-- CreateIndex
CREATE INDEX "RecallQuizSessionQuestion_questionId_idx" ON "RecallQuizSessionQuestion"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "RecallQuizSessionQuestion_sessionId_questionId_key" ON "RecallQuizSessionQuestion"("sessionId", "questionId");

