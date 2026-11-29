import { Request, Response, NextFunction } from "express";
import { runWithRequest } from "@core/context/request.context";

declare global {
  namespace Express {
    interface Request {
      timing?: {
        requestStart: number;
        middlewareStart: number;
        authStart: number;
        authEnd: number;
        dbStart: number;
        dbEnd: number;
        dbQueryTime: number;
        queryCount: number;
        serviceStart: number;
        serviceEnd: number;
        externalStart: number;
        externalEnd: number;
        requestId: string;
      };
    }
  }
}

export const timingMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const requestStart = process.hrtime.bigint();
  const requestId = Math.random().toString(36).substring(2, 10);

  req.timing = {
    requestStart: Number(requestStart),
    middlewareStart: Number(requestStart),
    authStart: 0,
    authEnd: 0,
    dbStart: 0,
    dbEnd: 0,
    dbQueryTime: 0,
    queryCount: 0,
    serviceStart: 0,
    serviceEnd: 0,
    externalStart: 0,
    externalEnd: 0,
    requestId,
  };

  const originalJson = res.json.bind(res);
  res.json = (body: any) => {
    const requestEnd = process.hrtime.bigint();
    const totalApiMs = Number(requestEnd - requestStart) / 1_000_000;

    const t = req.timing!;
    const middlewareMs = t.authStart
      ? (t.authStart - t.middlewareStart) / 1_000_000
      : 0;
    const authMs =
      t.authEnd && t.authStart ? (t.authEnd - t.authStart) / 1_000_000 : 0;
    const dbWallMs =
      t.dbEnd && t.dbStart ? (t.dbEnd - t.dbStart) / 1_000_000 : 0;
    const dbSumMs = Math.round(t.dbQueryTime || 0);
    const serviceMs =
      t.serviceEnd && t.serviceStart
        ? (t.serviceEnd - t.serviceStart) / 1_000_000
        : 0;
    const externalMs =
      t.externalEnd && t.externalStart
        ? (t.externalEnd - t.externalStart) / 1_000_000
        : 0;
    const cpuMs =
      totalApiMs - middlewareMs - authMs - dbWallMs - serviceMs - externalMs;

    if (body && typeof body === "object" && !Array.isArray(body)) {
      body.meta = {
        ...body.meta,
        db_query_ms: dbSumMs,
        total_api_ms: Math.round(totalApiMs),
        middleware_ms: Math.round(middlewareMs),
        auth_ms: Math.round(authMs),
        db_wall_ms: Math.round(dbWallMs),
        db_query_count: t.queryCount || 0,
        service_ms: Math.round(Math.max(0, serviceMs)),
        external_ms: Math.round(Math.max(0, externalMs)),
        cpu_ms: Math.round(Math.max(0, cpuMs)),
      };
    }

    const logLine = `[TIMING] ${req.method} ${req.originalUrl || req.url} | Total: ${Math.round(totalApiMs)}ms | Middleware: ${Math.round(middlewareMs)}ms | Auth: ${Math.round(authMs)}ms | DB_Sum: ${dbSumMs}ms | DB_Wall: ${Math.round(dbWallMs)}ms | Queries: ${t.queryCount || 0} | Service: ${Math.round(serviceMs)}ms | External: ${Math.round(externalMs)}ms | CPU: ${Math.round(cpuMs)}ms | Status: ${res.statusCode}`;
    console.log(logLine);

    return originalJson(body);
  };

  runWithRequest(req, () => next());
};

export const markAuthStart = (req: Request | undefined) => {
  if (req?.timing) req.timing.authStart = Number(process.hrtime.bigint());
};

export const markAuthEnd = (req: Request | undefined) => {
  if (req?.timing) req.timing.authEnd = Number(process.hrtime.bigint());
};

export const markDbStart = (req: Request | undefined) => {
  if (req?.timing && !req.timing.dbStart) {
    req.timing.dbStart = Number(process.hrtime.bigint());
  }
};

export const markDbEnd = (req: Request | undefined) => {
  if (req?.timing && req.timing.dbStart) {
    req.timing.dbEnd = Number(process.hrtime.bigint());
  }
};

export const addDbQueryTime = (req: Request | undefined, ms: number) => {
  if (req?.timing) {
    req.timing.dbQueryTime = (req.timing.dbQueryTime || 0) + ms;
    req.timing.queryCount = (req.timing.queryCount || 0) + 1;
  }
};

export const markServiceStart = (req: Request | undefined) => {
  if (req?.timing) req.timing.serviceStart = Number(process.hrtime.bigint());
};

export const markServiceEnd = (req: Request | undefined) => {
  if (req?.timing) req.timing.serviceEnd = Number(process.hrtime.bigint());
};

export const markExternalStart = (req: Request | undefined) => {
  if (req?.timing) req.timing.externalStart = Number(process.hrtime.bigint());
};

export const markExternalEnd = (req: Request | undefined) => {
  if (req?.timing) req.timing.externalEnd = Number(process.hrtime.bigint());
};
