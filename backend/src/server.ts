import dotenv from "dotenv";
import { createApp } from "@core/app";
import prisma from "@core/config/prisma";
import ApplicationService from "@modules/Applications/services/application.service";
import {
  assertValidEnvironment,
  getDatabaseConfig,
  host,
  port,
} from "@core/config/environment";
import { startKeepWarm } from "@core/config/keepWarm";

dotenv.config();

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function describeStartupFailure(error: unknown): string[] {
  const database = (() => {
    try {
      return getDatabaseConfig();
    } catch {
      return null;
    }
  })();

  const reason =
    error instanceof Error ? error.message.split("\n")[0] : String(error);

  return [
    "============================================================",
    "[startup] Cannot reach PostgreSQL.",
    database
      ? `  Target: ${database.host}:${database.port}/${database.database}`
      : "  Target: DATABASE_URL is missing or invalid",
    `  Reason: ${reason}`,
    "",
    "  Production checklist:",
    "   - DATABASE_URL must be your managed PostgreSQL URL, not localhost.",
    "   - Render: copy the database's External/Internal Database URL.",
    "   - If the provider requires TLS, append ?sslmode=require.",
    "   - The database must allow connections from this service's region.",
    "============================================================",
  ];
}

async function start(): Promise<void> {
  assertValidEnvironment();

  try {
    await withTimeout(prisma.$queryRaw`SELECT 1`, 20_000, "Database check");
    const database = getDatabaseConfig();
    console.log(
      `[startup] Database connected (${database.host}:${database.port}/${database.database})`
    );
  } catch (error) {
    console.error(describeStartupFailure(error).join("\n"));
    await prisma.$disconnect().catch(() => undefined);
    process.exit(1);
  }

  // The feature registry is code-defined and idempotent. Seeding at boot keeps
  // a fresh production database useful even when only migrations were run.
  try {
    await ApplicationService.seedRegistry();
  } catch (error) {
    console.error(
      "[startup] Application registry seed failed:",
      error instanceof Error ? error.message : error
    );
  }

  const app = createApp();

  const server = app.listen(port, host, () => {
    console.log(`Centroid API running on http://${host}:${port}`);
  });

  // Keep-alive must exceed the load balancer idle timeout, and
  // headersTimeout must exceed keepAliveTimeout (Node requirement).
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  // Keeps a free Render instance awake during the configured daily window.
  startKeepWarm();

  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down gracefully...`);

    server.close(async () => {
      await prisma.$disconnect();
      console.log("Prisma disconnected, HTTP server closed");
      process.exit(0);
    });

    setTimeout(() => {
      console.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10000);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGUSR2", async () => {
    await prisma.$disconnect();
    process.kill(process.pid, "SIGUSR2");
  });
}

void start().catch(async (error) => {
  console.error(
    "[startup] Fatal error:",
    error instanceof Error ? error.message : error
  );
  await prisma.$disconnect().catch(() => undefined);
  process.exit(1);
});
