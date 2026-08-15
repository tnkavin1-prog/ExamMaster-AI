-- Add unique constraint for one revision card per (user, knowledge point)

CREATE UNIQUE INDEX "RevisionCard_userId_knowledgePointId_key" ON "RevisionCard"("userId", "knowledgePointId");
