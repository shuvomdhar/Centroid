/**
 * Runs before `prisma migrate deploy` on `npm start`.
 *
 * Prisma's P1001 ("Can't reach database server at localhost:5432") looks like a
 * code bug but almost always means the deployed DATABASE_URL still points at a
 * developer machine. This prints the actual fix before migrations run.
 */
import "dotenv/config";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const problems = [];
const databaseUrl = (process.env.DATABASE_URL || "").trim();

if (!databaseUrl) {
  problems.push("DATABASE_URL is not set.");
} else {
  let parsed;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    problems.push("DATABASE_URL is not a valid URL.");
  }

  if (parsed) {
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
      problems.push(
        `DATABASE_URL must use postgresql:// (received ${parsed.protocol}).`
      );
    }

    const envName = (
      process.env.APP_ENV ||
      process.env.NODE_ENV ||
      ""
    ).toLowerCase();
    const production =
      envName === "production" ||
      (process.env.RENDER || "").toLowerCase() === "true";

    if (production && LOOPBACK.has(parsed.hostname.toLowerCase())) {
      problems.push(
        `DATABASE_URL points at ${parsed.hostname}, which only exists on your machine. ` +
          "In Render, open the Postgres service → Connections, copy the Internal " +
          "Database URL (or the External URL with ?sslmode=require), set it as " +
          "DATABASE_URL on the web service, and redeploy."
      );
    }
  }
}

if (problems.length > 0) {
  console.error("\n[startup] Cannot deploy: database configuration problem\n");
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    "\nAlso check Render → Environment → Secret Files for a .env file that " +
      "could be injecting local values.\n"
  );
  process.exit(1);
}
