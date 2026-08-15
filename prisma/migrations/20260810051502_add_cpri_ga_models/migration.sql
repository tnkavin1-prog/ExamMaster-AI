-- CreateTable
CREATE TABLE "CPRIModule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "icon" TEXT,
    "color" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CPRITopic" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "moduleId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CPRITopic_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "CPRIModule" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CPRISubtopic" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topicId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CPRISubtopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "CPRITopic" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "KnowledgePoint" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "moduleId" TEXT NOT NULL,
    "topicId" TEXT,
    "subtopicId" TEXT,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "coreFact" TEXT NOT NULL,
    "explanation" TEXT,
    "relatedFacts" JSONB,
    "memoryHook" TEXT,
    "examTrap" TEXT,
    "whyItMatters" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "importance" INTEGER NOT NULL DEFAULT 3,
    "cpriRelevance" INTEGER NOT NULL DEFAULT 3,
    "sourceType" TEXT NOT NULL DEFAULT 'ORIGINAL',
    "sourceReference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "tags" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "KnowledgePoint_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "CPRIModule" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "KnowledgePoint_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "CPRITopic" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "KnowledgePoint_subtopicId_fkey" FOREIGN KEY ("subtopicId") REFERENCES "CPRISubtopic" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CPRIQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "knowledgePointId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctOptionIndex" INTEGER NOT NULL,
    "explanation" TEXT,
    "whyOthersWrong" JSONB,
    "questionType" TEXT NOT NULL DEFAULT 'MCQ',
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "sourceType" TEXT NOT NULL DEFAULT 'ORIGINAL',
    "sourceReference" TEXT,
    "cpriRelevance" INTEGER NOT NULL DEFAULT 3,
    "qualityScore" REAL,
    "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "duplicateOfId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "createdById" TEXT,
    "approvedAt" DATETIME,
    "approvedById" TEXT,
    CONSTRAINT "CPRIQuestion_knowledgePointId_fkey" FOREIGN KEY ("knowledgePointId") REFERENCES "KnowledgePoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserKnowledgePointMastery" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "knowledgePointId" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "correct" INTEGER NOT NULL DEFAULT 0,
    "incorrect" INTEGER NOT NULL DEFAULT 0,
    "lastAttemptAt" DATETIME,
    "lastCorrectAt" DATETIME,
    "confidence" REAL NOT NULL DEFAULT 0,
    "masteryScore" REAL NOT NULL DEFAULT 0,
    "nextReviewAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "forgettingRisk" REAL NOT NULL DEFAULT 0,
    "easeFactor" REAL NOT NULL DEFAULT 2.5,
    "intervalDays" INTEGER NOT NULL DEFAULT 0,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserKnowledgePointMastery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserKnowledgePointMastery_knowledgePointId_fkey" FOREIGN KEY ("knowledgePointId") REFERENCES "KnowledgePoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RevisionCard" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "knowledgePointId" TEXT NOT NULL,
    "questionId" TEXT,
    "cardType" TEXT NOT NULL DEFAULT 'FACT',
    "dueAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReviewedAt" DATETIME,
    "nextReviewAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "easeFactor" REAL NOT NULL DEFAULT 2.5,
    "intervalDays" INTEGER NOT NULL DEFAULT 0,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "totalReviews" INTEGER NOT NULL DEFAULT 0,
    "correctReviews" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RevisionCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RevisionCard_knowledgePointId_fkey" FOREIGN KEY ("knowledgePointId") REFERENCES "KnowledgePoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RevisionCard_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "CPRIQuestion" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CPRIQuestionAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "knowledgePointId" TEXT NOT NULL,
    "selectedIndex" INTEGER,
    "isCorrect" BOOLEAN NOT NULL,
    "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0,
    "confidence" INTEGER,
    "mode" TEXT NOT NULL DEFAULT 'PRACTICE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CPRIQuestionAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CPRIQuestionAttempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "CPRIQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CurrentAffair" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "eventDate" DATETIME NOT NULL,
    "category" TEXT NOT NULL,
    "subcategory" TEXT,
    "summary" TEXT NOT NULL,
    "whyImportant" TEXT,
    "examFacts" JSONB,
    "possibleMCQ" TEXT,
    "relatedStaticKP" TEXT,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "verificationDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isDaily" BOOLEAN NOT NULL DEFAULT false,
    "isWeekly" BOOLEAN NOT NULL DEFAULT false,
    "isMonthly" BOOLEAN NOT NULL DEFAULT false,
    "isQuarterly" BOOLEAN NOT NULL DEFAULT false,
    "isHalfYearly" BOOLEAN NOT NULL DEFAULT false,
    "isYearly" BOOLEAN NOT NULL DEFAULT false,
    "cpriPriority" INTEGER NOT NULL DEFAULT 5,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "tags" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CurrentAffairProgress" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "currentAffairId" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isMastered" BOOLEAN NOT NULL DEFAULT false,
    "masteryScore" REAL NOT NULL DEFAULT 0,
    "lastReviewedAt" DATETIME,
    "nextReviewAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CurrentAffairProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CurrentAffairProgress_currentAffairId_fkey" FOREIGN KEY ("currentAffairId") REFERENCES "CurrentAffair" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CPRIPYQ" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examName" TEXT NOT NULL DEFAULT 'CPRI Assistant Grade II',
    "year" INTEGER NOT NULL,
    "questionText" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctOptionIndex" INTEGER NOT NULL,
    "explanation" TEXT,
    "subject" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "subtopic" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "knowledgePointId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Bookmark" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "note" TEXT,
    "questionId" TEXT,
    "examQuestionId" TEXT,
    "noteRefId" TEXT,
    "vocabularyWordId" TEXT,
    "extractedItemId" TEXT,
    "cpriQuestionId" TEXT,
    "currentAffairId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_examQuestionId_fkey" FOREIGN KEY ("examQuestionId") REFERENCES "ExamQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_noteRefId_fkey" FOREIGN KEY ("noteRefId") REFERENCES "Note" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_vocabularyWordId_fkey" FOREIGN KEY ("vocabularyWordId") REFERENCES "VocabularyWord" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_extractedItemId_fkey" FOREIGN KEY ("extractedItemId") REFERENCES "ExtractedItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_cpriQuestionId_fkey" FOREIGN KEY ("cpriQuestionId") REFERENCES "CPRIQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_currentAffairId_fkey" FOREIGN KEY ("currentAffairId") REFERENCES "CurrentAffair" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Bookmark" ("createdAt", "examQuestionId", "extractedItemId", "id", "note", "noteRefId", "questionId", "type", "userId", "vocabularyWordId") SELECT "createdAt", "examQuestionId", "extractedItemId", "id", "note", "noteRefId", "questionId", "type", "userId", "vocabularyWordId" FROM "Bookmark";
DROP TABLE "Bookmark";
ALTER TABLE "new_Bookmark" RENAME TO "Bookmark";
CREATE INDEX "Bookmark_userId_idx" ON "Bookmark"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "CPRIModule_code_key" ON "CPRIModule"("code");

-- CreateIndex
CREATE INDEX "CPRIModule_code_idx" ON "CPRIModule"("code");

-- CreateIndex
CREATE INDEX "CPRIModule_order_idx" ON "CPRIModule"("order");

-- CreateIndex
CREATE INDEX "CPRITopic_moduleId_idx" ON "CPRITopic"("moduleId");

-- CreateIndex
CREATE INDEX "CPRITopic_order_idx" ON "CPRITopic"("order");

-- CreateIndex
CREATE UNIQUE INDEX "CPRITopic_moduleId_code_key" ON "CPRITopic"("moduleId", "code");

-- CreateIndex
CREATE INDEX "CPRISubtopic_topicId_idx" ON "CPRISubtopic"("topicId");

-- CreateIndex
CREATE INDEX "CPRISubtopic_order_idx" ON "CPRISubtopic"("order");

-- CreateIndex
CREATE UNIQUE INDEX "CPRISubtopic_topicId_code_key" ON "CPRISubtopic"("topicId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgePoint_code_key" ON "KnowledgePoint"("code");

-- CreateIndex
CREATE INDEX "KnowledgePoint_moduleId_idx" ON "KnowledgePoint"("moduleId");

-- CreateIndex
CREATE INDEX "KnowledgePoint_topicId_idx" ON "KnowledgePoint"("topicId");

-- CreateIndex
CREATE INDEX "KnowledgePoint_subtopicId_idx" ON "KnowledgePoint"("subtopicId");

-- CreateIndex
CREATE INDEX "KnowledgePoint_difficulty_idx" ON "KnowledgePoint"("difficulty");

-- CreateIndex
CREATE INDEX "KnowledgePoint_cpriRelevance_idx" ON "KnowledgePoint"("cpriRelevance");

-- CreateIndex
CREATE INDEX "KnowledgePoint_status_idx" ON "KnowledgePoint"("status");

-- CreateIndex
CREATE INDEX "KnowledgePoint_importance_idx" ON "KnowledgePoint"("importance");

-- CreateIndex
CREATE INDEX "CPRIQuestion_knowledgePointId_idx" ON "CPRIQuestion"("knowledgePointId");

-- CreateIndex
CREATE INDEX "CPRIQuestion_difficulty_idx" ON "CPRIQuestion"("difficulty");

-- CreateIndex
CREATE INDEX "CPRIQuestion_sourceType_idx" ON "CPRIQuestion"("sourceType");

-- CreateIndex
CREATE INDEX "CPRIQuestion_cpriRelevance_idx" ON "CPRIQuestion"("cpriRelevance");

-- CreateIndex
CREATE INDEX "CPRIQuestion_verificationStatus_idx" ON "CPRIQuestion"("verificationStatus");

-- CreateIndex
CREATE INDEX "CPRIQuestion_createdAt_idx" ON "CPRIQuestion"("createdAt");

-- CreateIndex
CREATE INDEX "UserKnowledgePointMastery_userId_idx" ON "UserKnowledgePointMastery"("userId");

-- CreateIndex
CREATE INDEX "UserKnowledgePointMastery_knowledgePointId_idx" ON "UserKnowledgePointMastery"("knowledgePointId");

-- CreateIndex
CREATE INDEX "UserKnowledgePointMastery_nextReviewAt_idx" ON "UserKnowledgePointMastery"("nextReviewAt");

-- CreateIndex
CREATE INDEX "UserKnowledgePointMastery_masteryScore_idx" ON "UserKnowledgePointMastery"("masteryScore");

-- CreateIndex
CREATE INDEX "UserKnowledgePointMastery_forgettingRisk_idx" ON "UserKnowledgePointMastery"("forgettingRisk");

-- CreateIndex
CREATE UNIQUE INDEX "UserKnowledgePointMastery_userId_knowledgePointId_key" ON "UserKnowledgePointMastery"("userId", "knowledgePointId");

-- CreateIndex
CREATE INDEX "RevisionCard_userId_idx" ON "RevisionCard"("userId");

-- CreateIndex
CREATE INDEX "RevisionCard_knowledgePointId_idx" ON "RevisionCard"("knowledgePointId");

-- CreateIndex
CREATE INDEX "RevisionCard_dueAt_idx" ON "RevisionCard"("dueAt");

-- CreateIndex
CREATE INDEX "RevisionCard_nextReviewAt_idx" ON "RevisionCard"("nextReviewAt");

-- CreateIndex
CREATE INDEX "RevisionCard_cardType_idx" ON "RevisionCard"("cardType");

-- CreateIndex
CREATE INDEX "CPRIQuestionAttempt_userId_idx" ON "CPRIQuestionAttempt"("userId");

-- CreateIndex
CREATE INDEX "CPRIQuestionAttempt_questionId_idx" ON "CPRIQuestionAttempt"("questionId");

-- CreateIndex
CREATE INDEX "CPRIQuestionAttempt_knowledgePointId_idx" ON "CPRIQuestionAttempt"("knowledgePointId");

-- CreateIndex
CREATE INDEX "CPRIQuestionAttempt_createdAt_idx" ON "CPRIQuestionAttempt"("createdAt");

-- CreateIndex
CREATE INDEX "CPRIQuestionAttempt_mode_idx" ON "CPRIQuestionAttempt"("mode");

-- CreateIndex
CREATE INDEX "CurrentAffair_eventDate_idx" ON "CurrentAffair"("eventDate");

-- CreateIndex
CREATE INDEX "CurrentAffair_category_idx" ON "CurrentAffair"("category");

-- CreateIndex
CREATE INDEX "CurrentAffair_cpriPriority_idx" ON "CurrentAffair"("cpriPriority");

-- CreateIndex
CREATE INDEX "CurrentAffair_status_idx" ON "CurrentAffair"("status");

-- CreateIndex
CREATE INDEX "CurrentAffair_isDaily_isWeekly_isMonthly_isQuarterly_isHalfYearly_isYearly_idx" ON "CurrentAffair"("isDaily", "isWeekly", "isMonthly", "isQuarterly", "isHalfYearly", "isYearly");

-- CreateIndex
CREATE INDEX "CurrentAffairProgress_userId_idx" ON "CurrentAffairProgress"("userId");

-- CreateIndex
CREATE INDEX "CurrentAffairProgress_nextReviewAt_idx" ON "CurrentAffairProgress"("nextReviewAt");

-- CreateIndex
CREATE UNIQUE INDEX "CurrentAffairProgress_userId_currentAffairId_key" ON "CurrentAffairProgress"("userId", "currentAffairId");

-- CreateIndex
CREATE INDEX "CPRIPYQ_year_idx" ON "CPRIPYQ"("year");

-- CreateIndex
CREATE INDEX "CPRIPYQ_subject_topic_idx" ON "CPRIPYQ"("subject", "topic");

-- CreateIndex
CREATE INDEX "CPRIPYQ_difficulty_idx" ON "CPRIPYQ"("difficulty");

-- CreateIndex
CREATE INDEX "CPRIPYQ_verified_idx" ON "CPRIPYQ"("verified");
