import { Response } from "express";
import { DateTime } from "luxon";
import type { PaginatedData } from "@shared/types/api.types";

// Consistent API envelope: status, message, timestamp, data, errorCode, meta.
class ResponseHandler {
  private static send(
    res: Response,
    httpCode: number,
    status: string,
    message: string,
    data: any = null,
    errorCode: any = ""
  ) {
    const req = res.req as any;
    const t = req?.timing;

    let dbQueryMs = 0;
    let totalApiMs = 0;
    let middlewareMs = 0;
    let authMs = 0;
    let dbWallMs = 0;
    let serviceMs = 0;
    let externalMs = 0;
    let cpuMs = 0;
    let queryCount = 0;

    if (t) {
      dbQueryMs = Math.round(t.dbQueryTime || 0);
      queryCount = t.queryCount || 0;

      if (t.requestStart) {
        totalApiMs = Math.round(
          Number(process.hrtime.bigint() - BigInt(t.requestStart)) / 1_000_000
        );
      }

      middlewareMs =
        t.authStart && t.middlewareStart
          ? Math.round((t.authStart - t.middlewareStart) / 1_000_000)
          : 0;
      authMs =
        t.authEnd && t.authStart
          ? Math.round((t.authEnd - t.authStart) / 1_000_000)
          : 0;
      dbWallMs =
        t.dbEnd && t.dbStart
          ? Math.round((t.dbEnd - t.dbStart) / 1_000_000)
          : 0;
      serviceMs =
        t.serviceEnd && t.serviceStart
          ? Math.round((t.serviceEnd - t.serviceStart) / 1_000_000)
          : 0;
      externalMs =
        t.externalEnd && t.externalStart
          ? Math.round((t.externalEnd - t.externalStart) / 1_000_000)
          : 0;
      cpuMs = Math.max(
        0,
        totalApiMs - middlewareMs - authMs - dbWallMs - serviceMs - externalMs
      );
    }

    const logLine = `[TIMING] ${req?.method} ${req?.originalUrl || req?.url} | Total: ${totalApiMs}ms | DB_Sum: ${dbQueryMs}ms | DB_Wall: ${dbWallMs}ms | Queries: ${queryCount} | Middleware: ${middlewareMs}ms | Auth: ${authMs}ms | Service: ${serviceMs}ms | External: ${externalMs}ms | CPU: ${cpuMs}ms | Status: ${httpCode}`;
    console.log(logLine);

    const body = JSON.stringify(
      {
        status,
        message,
        timestamp: DateTime.now().toISO(),
        data: data ?? null,
        errorCode,
        meta: {
          db_query_ms: dbQueryMs,
          total_api_ms: totalApiMs,
          middleware_ms: middlewareMs,
          auth_ms: authMs,
          db_wall_ms: dbWallMs,
          db_query_count: queryCount,
          service_ms: serviceMs,
          external_ms: externalMs,
          cpu_ms: cpuMs,
        },
      },
      (_, value) => (typeof value === "bigint" ? Number(value) : value)
    );

    return res.status(httpCode).type("application/json").send(body);
  }

  static sendSuccess(res: Response, message: string = "Success", data: any = null) {
    return this.send(res, 200, "success", message, data);
  }

  /** Sends a paginated list using the shared `PaginatedData` DTO. */
  static sendPaginated<T>(
    res: Response,
    message: string,
    data: PaginatedData<T>
  ) {
    return this.sendSuccess(res, message, data);
  }

  static sendFail(
    res: Response,
    message: string,
    data: any = null,
    errorCode: any = ""
  ) {
    return this.send(res, 200, "fail", message, data, errorCode);
  }

  static sendError(
    res: Response,
    message: string = "Internal Server Error",
    data: any = null,
    errorCode: any = "",
    httpCode: number = 500
  ) {
    return this.send(res, httpCode, "error", message, data, errorCode);
  }

  static sendUnauthorized(
    res: Response,
    message: string = "Unauthorized",
    errorCode: any = ""
  ) {
    return this.send(res, 401, "fail", message, null, errorCode);
  }

  static sendNotFound(
    res: Response,
    message: string = "Not Found",
    errorCode: any = ""
  ) {
    return this.send(res, 404, "fail", message, null, errorCode);
  }

  static sendForbidden(
    res: Response,
    message: string = "Forbidden",
    errorCode: any = ""
  ) {
    return this.send(res, 403, "fail", message, null, errorCode);
  }

  static sendBadRequest(
    res: Response,
    message: string = "Bad Request",
    data: any = null,
    errorCode: any = ""
  ) {
    return this.send(res, 400, "fail", message, data, errorCode);
  }
}

export default ResponseHandler;
