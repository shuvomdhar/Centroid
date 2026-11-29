-- DropIndex
DROP INDEX "SafekeyColumn_folderId_name_key";

-- AlterTable
ALTER TABLE "SafekeyColumn" ADD COLUMN     "status" "ContentStatus" NOT NULL DEFAULT 'active';

-- AlterTable
ALTER TABLE "SafekeyItemValue" ADD COLUMN     "status" "ContentStatus" NOT NULL DEFAULT 'active';

-- CreateIndex
CREATE INDEX "SafekeyColumn_folderId_name_idx" ON "SafekeyColumn"("folderId", "name");

-- CreateIndex
CREATE INDEX "SafekeyColumn_folderId_status_idx" ON "SafekeyColumn"("folderId", "status");

-- CreateIndex
CREATE INDEX "SafekeyItemValue_itemId_status_idx" ON "SafekeyItemValue"("itemId", "status");
