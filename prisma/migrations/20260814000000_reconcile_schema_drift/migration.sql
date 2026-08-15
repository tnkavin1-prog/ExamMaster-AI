-- Reconcile schema drift: StudyTopic / TopicRevisionLog were present in the
-- development database but missing from migration history (a previous
-- migration was edited after being applied). This migration records the
-- existing state so history matches the actual schema. It is marked as
-- applied WITHOUT execution (the tables already exist in dev.db).

-- CreateTable
CREATE TABLE "StudyTopic" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "subjectId" TEXT,
    "studyDate" DATETIME NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "notes" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "filePath" TEXT,
    "fileName" TEXT,
    "fileSize" INTEGER,
    "fileType" TEXT,
    "currentStep" INTEGER NOT NULL DEFAULT 0,
    "nextRevisionDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DUE_TODAY',
    "snoozedUntil" DATETIME,
    "lastRetention" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StudyTopic_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudyTopic_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TopicRevisionLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topicId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "revisionStep" INTEGER NOT NULL,
    "scheduledDate" DATETIME NOT NULL,
    "completedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "retention" TEXT,
    "notes" TEXT,
    CONSTRAINT "TopicRevisionLog_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "StudyTopic" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "StudyTopic_userId_idx" ON "StudyTopic"("userId");

-- CreateIndex
CREATE INDEX "StudyTopic_nextRevisionDate_idx" ON "StudyTopic"("nextRevisionDate");

-- CreateIndex
CREATE INDEX "StudyTopic_status_idx" ON "StudyTopic"("status");

-- CreateIndex
CREATE INDEX "StudyTopic_studyDate_idx" ON "StudyTopic"("studyDate");

-- CreateIndex
CREATE INDEX "TopicRevisionLog_topicId_idx" ON "TopicRevisionLog"("topicId");

-- CreateIndex
CREATE INDEX "TopicRevisionLog_userId_idx" ON "TopicRevisionLog"("userId");