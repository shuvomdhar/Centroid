/**
 * Removes only Playwright's dummy accounts from the development database.
 * Cascading deletes clear sessions, accounts, settings and notes.
 * Never run against a production DATABASE_URL.
 */
import dotenv from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

dotenv.config();

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for e2e cleanup.");
if (process.env.APP_ENV === "production" || process.env.NODE_ENV === "production") {
  throw new Error("Refusing to clean e2e accounts in a production environment.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const result = await prisma.user.deleteMany({
  where: { email: { startsWith: "e2e_" } },
});

await prisma.$disconnect();
console.log(`Removed ${result.count} e2e test user(s).`);
