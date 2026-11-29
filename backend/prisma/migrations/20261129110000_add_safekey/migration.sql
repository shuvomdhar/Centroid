-- CreateEnum
CREATE TYPE "SafekeyColumnType" AS ENUM ('text', 'password', 'email', 'username', 'url', 'note', 'number', 'date');

-- CreateTable
CREATE TABLE "SafekeyFolder" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "color" TEXT NOT NULL DEFAULT 'olive',
    "icon" TEXT NOT NULL DEFAULT 'folder',
    "status" "ContentStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SafekeyFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafekeyColumn" (
    "id" SERIAL NOT NULL,
    "folderId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" "SafekeyColumnType" NOT NULL DEFAULT 'text',
    "isSecret" BOOLEAN NOT NULL DEFAULT false,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SafekeyColumn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafekeyItem" (
    "id" SERIAL NOT NULL,
    "folderId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "status" "ContentStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SafekeyItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafekeyItemValue" (
    "id" SERIAL NOT NULL,
    "itemId" INTEGER NOT NULL,
    "columnId" INTEGER NOT NULL,
    "value" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SafekeyItemValue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SafekeyFolder_userId_status_updatedAt_idx" ON "SafekeyFolder"("userId", "status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SafekeyFolder_userId_name_key" ON "SafekeyFolder"("userId", "name");

-- CreateIndex
CREATE INDEX "SafekeyColumn_folderId_position_idx" ON "SafekeyColumn"("folderId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "SafekeyColumn_folderId_name_key" ON "SafekeyColumn"("folderId", "name");

-- CreateIndex
CREATE INDEX "SafekeyItem_folderId_status_createdAt_idx" ON "SafekeyItem"("folderId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "SafekeyItem_userId_status_idx" ON "SafekeyItem"("userId", "status");

-- CreateIndex
CREATE INDEX "SafekeyItemValue_columnId_idx" ON "SafekeyItemValue"("columnId");

-- CreateIndex
CREATE UNIQUE INDEX "SafekeyItemValue_itemId_columnId_key" ON "SafekeyItemValue"("itemId", "columnId");

-- AddForeignKey
ALTER TABLE "SafekeyFolder" ADD CONSTRAINT "SafekeyFolder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafekeyColumn" ADD CONSTRAINT "SafekeyColumn_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "SafekeyFolder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafekeyItem" ADD CONSTRAINT "SafekeyItem_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "SafekeyFolder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafekeyItem" ADD CONSTRAINT "SafekeyItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafekeyItemValue" ADD CONSTRAINT "SafekeyItemValue_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "SafekeyItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafekeyItemValue" ADD CONSTRAINT "SafekeyItemValue_columnId_fkey" FOREIGN KEY ("columnId") REFERENCES "SafekeyColumn"("id") ON DELETE CASCADE ON UPDATE CASCADE;
