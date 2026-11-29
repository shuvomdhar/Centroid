-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('active', 'inactive', 'archive', 'failure');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "status" "AccountStatus" NOT NULL DEFAULT 'active';

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");
