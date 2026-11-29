-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('active', 'archived');

-- Keep the existing board column and its data: rename it to "boardStatus".
ALTER INDEX "Idea_userId_status_idx" RENAME TO "Idea_userId_boardStatus_idx";
ALTER TABLE "Idea" RENAME COLUMN "status" TO "boardStatus";

-- Add the lifecycle column to Idea. Existing ideas are active.
ALTER TABLE "Idea" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'active';

-- Replace Note.archived with the shared lifecycle column, preserving values.
ALTER TABLE "Note" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'active';
UPDATE "Note" SET "status" = 'archived' WHERE "archived" = true;
DROP INDEX "Note_userId_archived_idx";
ALTER TABLE "Note" DROP COLUMN "archived";

-- CreateIndex
CREATE INDEX "Idea_userId_status_idx" ON "Idea"("userId", "status");

-- CreateIndex
CREATE INDEX "Note_userId_status_idx" ON "Note"("userId", "status");
