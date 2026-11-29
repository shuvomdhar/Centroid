-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('available', 'coming_soon', 'disabled');

-- CreateTable
CREATE TABLE "Application" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "iconKey" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'coming_soon',
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Application_key_key" ON "Application"("key");

-- CreateIndex
CREATE INDEX "Application_status_displayOrder_idx" ON "Application"("status", "displayOrder");
