import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import { PrismaClient } from "../../generated/prisma/client";
import { getRequest } from "@core/context/request.context";
import {
  markDbStart,
  markDbEnd,
  addDbQueryTime,
} from "@shared/middleware/timing.middleware";

dotenv.config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env and configure the PostgreSQL connection string."
  );
}

const adapter = new PrismaPg({ connectionString });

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
