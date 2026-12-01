import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { getRequest } from "@core/context/request.context";
import {
  markDbStart,
  markDbEnd,
  addDbQueryTime,
} from "@shared/middleware/timing.middleware";
import { getDatabaseConfig } from "@core/config/environment";

const database = getDatabaseConfig();

/**
 * `sslmode` in DATABASE_URL is honoured by pg. DATABASE_SSL=true is available
 * for providers that require TLS but do not support query parameters.
 */
const adapter = new PrismaPg({
  connectionString: database.connectionString,
  max: Number(process.env.DATABASE_POOL_MAX || 10),
  connectionTimeoutMillis: Number(
    process.env.DATABASE_CONNECT_TIMEOUT_MS || 15000
  ),
  idleTimeoutMillis: Number(process.env.DATABASE_IDLE_TIMEOUT_MS || 30000),
  ...(database.ssl === undefined ? {} : { ssl: database.ssl }),
});

/**
 * Single Prisma client per process, with a request-scoped timing extension.
 * Query timings are collected on req.timing and surfaced in the response
 * `meta` block.
 */
const prisma = new PrismaClient({ adapter }).$extends({
  query: {
    $allModels: {
      // Cast keeps the extension compatible with the generated client; the
      // returned client still exposes fully typed model delegates.
      $allOperations: (async ({ args, query }: any) => {
        const req = getRequest();
        if (!req?.timing || !req.timing.requestId) {
          return query(args);
        }

        markDbStart(req);
        const start = process.hrtime.bigint();
        const result = await query(args);
        const end = process.hrtime.bigint();
        addDbQueryTime(req, Number(end - start) / 1_000_000);
        markDbEnd(req);

        return result;
      }) as any,
    },
  },
});

export default prisma;
