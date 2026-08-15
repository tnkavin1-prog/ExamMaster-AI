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
    "knowledgePointId" TEXT,
    "cpriTopicId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_examQuestionId_fkey" FOREIGN KEY ("examQuestionId") REFERENCES "ExamQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_noteRefId_fkey" FOREIGN KEY ("noteRefId") REFERENCES "Note" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_vocabularyWordId_fkey" FOREIGN KEY ("vocabularyWordId") REFERENCES "VocabularyWord" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_extractedItemId_fkey" FOREIGN KEY ("extractedItemId") REFERENCES "ExtractedItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_cpriQuestionId_fkey" FOREIGN KEY ("cpriQuestionId") REFERENCES "CPRIQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_currentAffairId_fkey" FOREIGN KEY ("currentAffairId") REFERENCES "CurrentAffair" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_knowledgePointId_fkey" FOREIGN KEY ("knowledgePointId") REFERENCES "KnowledgePoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bookmark_cpriTopicId_fkey" FOREIGN KEY ("cpriTopicId") REFERENCES "CPRITopic" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Bookmark" ("cpriQuestionId", "createdAt", "currentAffairId", "examQuestionId", "extractedItemId", "id", "note", "noteRefId", "questionId", "type", "userId", "vocabularyWordId") SELECT "cpriQuestionId", "createdAt", "currentAffairId", "examQuestionId", "extractedItemId", "id", "note", "noteRefId", "questionId", "type", "userId", "vocabularyWordId" FROM "Bookmark";
DROP TABLE "Bookmark";
ALTER TABLE "new_Bookmark" RENAME TO "Bookmark";
CREATE INDEX "Bookmark_userId_idx" ON "Bookmark"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
