import prisma from "@core/config/prisma";
import { getKeepWarmStatus } from "@core/config/keepWarm";

export default class HealthService {
  static getStatus(verbose: boolean = false) {
    const status: Record<string, unknown> = {
      status: "ok",
      uptime_seconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      keep_warm: getKeepWarmStatus(),
    };

    if (verbose) {
      status.env = process.env.APP_ENV || "local";
      status.node = process.version;
      status.memory_mb = Math.round(process.memoryUsage().rss / 1024 / 1024);
    }

    return status;
  }

  /**
   * Readiness probe for required dependencies. Returns only a boolean; errors
   * are consumed here so no SQL or connection detail reaches the response.
   */
  static async isReady(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
