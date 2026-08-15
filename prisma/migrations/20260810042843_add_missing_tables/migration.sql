-- CreateTable
CREATE TABLE "ReasoningAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "generatorId" TEXT NOT NULL,
    "seed" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "difficultyB" REAL NOT NULL DEFAULT 0,
    "selectedId" TEXT,
    "correctId" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "timeMs" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReasoningAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReasoningAbility" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "theta" REAL NOT NULL DEFAULT 0,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "correct" INTEGER NOT NULL DEFAULT 0,
    "lastSeen" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ReasoningAbility_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DailySubjectProgress" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "DailySubjectProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DailySubjectProgress_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Exam" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "durationMinutes" INTEGER NOT NULL,
    "totalMarks" REAL NOT NULL,
    "marksPerCorrect" REAL NOT NULL,
    "negativePerWrong" REAL NOT NULL,
    "instructions" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "generated" BOOLEAN NOT NULL DEFAULT false,
    "shuffleQuestions" BOOLEAN NOT NULL DEFAULT false,
    "shuffleOptions" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ExamQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "topic" TEXT NOT NULL DEFAULT 'General',
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "text" TEXT NOT NULL,
    "correctOptionIndex" INTEGER NOT NULL,
    "explanation" TEXT,
    "order" INTEGER NOT NULL,
    CONSTRAINT "ExamQuestion_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExamOption" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    CONSTRAINT "ExamOption_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExamAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "userId" TEXT,
    "mode" TEXT NOT NULL DEFAULT 'MOCK',
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "seed" INTEGER NOT NULL DEFAULT 0,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" DATETIME,
    "score" REAL,
    "correctCount" INTEGER,
    "wrongCount" INTEGER,
    "skippedCount" INTEGER,
    "timeTakenSeconds" INTEGER,
    "percentile" REAL,
    CONSTRAINT "ExamAttempt_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExamAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExamAnswer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "attemptId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "selectedIndex" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'NOT_VISITED',
    "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0,
    "markedCorrect" BOOLEAN,
    "marksAwarded" REAL,
    CONSTRAINT "ExamAnswer_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "ExamAttempt" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExamAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemIRTParams" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionId" TEXT NOT NULL,
    "irtModel" TEXT NOT NULL DEFAULT 'TWO_PL',
    "discrimination" REAL NOT NULL DEFAULT 1.0,
    "irtDifficulty" REAL NOT NULL DEFAULT 0.0,
    "guessing" REAL NOT NULL DEFAULT 0.0,
    "discriminationSE" REAL,
    "difficultySE" REAL,
    "guessingSE" REAL,
    "sampleSize" INTEGER NOT NULL DEFAULT 0,
    "calibrationStatus" TEXT NOT NULL DEFAULT 'PROVISIONAL',
    "lastCalibratedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ItemIRTParams_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CalibrationLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "runId" TEXT NOT NULL,
    "irtModel" TEXT NOT NULL,
    "responseCount" INTEGER NOT NULL,
    "studentCount" INTEGER NOT NULL,
    "itemCount" INTEGER NOT NULL,
    "iterations" INTEGER NOT NULL,
    "convergenceError" REAL,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "StudentAbility" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "theta" REAL NOT NULL DEFAULT 0,
    "standardError" REAL NOT NULL DEFAULT 1,
    "method" TEXT NOT NULL DEFAULT 'MAP',
    "responseCount" INTEGER NOT NULL DEFAULT 0,
    "lastUpdated" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ItemResponseLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "correct" BOOLEAN NOT NULL,
    "selectedIndex" INTEGER,
    "responseTimeMs" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ItemResponseLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudyGoal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "targetValue" REAL NOT NULL,
    "currentValue" REAL NOT NULL DEFAULT 0,
    "unit" TEXT NOT NULL,
    "deadline" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "achievedAt" DATETIME,
    CONSTRAINT "StudyGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_examQuestionId_fkey" FOREIGN KEY ("examQuestionId") REFERENCES "ExamQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_noteRefId_fkey" FOREIGN KEY ("noteRefId") REFERENCES "Note" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_vocabularyWordId_fkey" FOREIGN KEY ("vocabularyWordId") REFERENCES "VocabularyWord" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_extractedItemId_fkey" FOREIGN KEY ("extractedItemId") REFERENCES "ExtractedItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Bookmark" ("createdAt", "extractedItemId", "id", "note", "noteRefId", "questionId", "type", "userId", "vocabularyWordId") SELECT "createdAt", "extractedItemId", "id", "note", "noteRefId", "questionId", "type", "userId", "vocabularyWordId" FROM "Bookmark";
DROP TABLE "Bookmark";
ALTER TABLE "new_Bookmark" RENAME TO "Bookmark";
CREATE INDEX "Bookmark_userId_idx" ON "Bookmark"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "ReasoningAttempt_userId_topic_idx" ON "ReasoningAttempt"("userId", "topic");

-- CreateIndex
CREATE INDEX "ReasoningAttempt_userId_createdAt_idx" ON "ReasoningAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ReasoningAttempt_generatorId_idx" ON "ReasoningAttempt"("generatorId");

-- CreateIndex
CREATE INDEX "ReasoningAbility_userId_idx" ON "ReasoningAbility"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ReasoningAbility_userId_topic_key" ON "ReasoningAbility"("userId", "topic");

-- CreateIndex
CREATE INDEX "DailySubjectProgress_userId_date_idx" ON "DailySubjectProgress"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DailySubjectProgress_userId_subjectId_date_key" ON "DailySubjectProgress"("userId", "subjectId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Exam_slug_key" ON "Exam"("slug");

-- CreateIndex
CREATE INDEX "ExamQuestion_examId_idx" ON "ExamQuestion"("examId");

-- CreateIndex
CREATE INDEX "ExamQuestion_subject_difficulty_idx" ON "ExamQuestion"("subject", "difficulty");

-- CreateIndex
CREATE INDEX "ExamOption_questionId_idx" ON "ExamOption"("questionId");

-- CreateIndex
CREATE INDEX "ExamAttempt_examId_idx" ON "ExamAttempt"("examId");

-- CreateIndex
CREATE INDEX "ExamAttempt_userId_idx" ON "ExamAttempt"("userId");

-- CreateIndex
CREATE INDEX "ExamAnswer_attemptId_idx" ON "ExamAnswer"("attemptId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamAnswer_attemptId_questionId_key" ON "ExamAnswer"("attemptId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "ItemIRTParams_questionId_key" ON "ItemIRTParams"("questionId");

-- CreateIndex
CREATE INDEX "ItemIRTParams_calibrationStatus_idx" ON "ItemIRTParams"("calibrationStatus");

-- CreateIndex
CREATE INDEX "CalibrationLog_runId_idx" ON "CalibrationLog"("runId");

-- CreateIndex
CREATE INDEX "CalibrationLog_createdAt_idx" ON "CalibrationLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StudentAbility_userId_key" ON "StudentAbility"("userId");

-- CreateIndex
CREATE INDEX "StudentAbility_theta_idx" ON "StudentAbility"("theta");

-- CreateIndex
CREATE INDEX "ItemResponseLog_userId_idx" ON "ItemResponseLog"("userId");

-- CreateIndex
CREATE INDEX "ItemResponseLog_questionId_idx" ON "ItemResponseLog"("questionId");

-- CreateIndex
CREATE INDEX "ItemResponseLog_attemptId_idx" ON "ItemResponseLog"("attemptId");

-- CreateIndex
CREATE INDEX "StudyGoal_userId_idx" ON "StudyGoal"("userId");

-- CreateIndex
CREATE INDEX "StudyGoal_status_idx" ON "StudyGoal"("status");
