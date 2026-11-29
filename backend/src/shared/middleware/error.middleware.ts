import ResponseHandler from "@utils/handlers/response.handlers";
import AccountStatusService from "@modules/Auth/services/account-status.service";
import { getRequest } from "@core/context/request.context";
import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import AppErrorHandler from "@utils/handlers/appError.handlers";

export const errorMiddleware: ErrorRequestHandler = (
  err,
  _req,
  res,
  _next
): any => {
  // Zod validation error
  if (err instanceof ZodError) {
    const formatted = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return ResponseHandler.sendBadRequest(
      res,
      "Validation Error",
      formatted,
      (err as any).errorCode || "VALIDATION_ERROR"
    );
  }

  // Application-layer error
  if (err instanceof AppErrorHandler) {
    if (err.statusCode >= 500) {
      const userId = (getRequest() as any)?.userId;
      if (userId) {
        void AccountStatusService.markFailure(userId).catch(() => undefined);
      }
    }
    return ResponseHandler.sendError(
      res,
      err.message,
      null,
      err.errorCode,
      err.statusCode
    );
  }

  // HTTP-layer errors (for example body-parser) carry a 4xx status code.
  const statusCode =
    typeof (err as any).statusCode === "number"
      ? (err as any).statusCode
      : typeof (err as any).status === "number"
        ? (err as any).status
        : 500;

  if (statusCode >= 400 && statusCode < 500) {
    const errorCode =
      (err as any).type === "entity.parse.failed"
        ? "INVALID_JSON"
        : "BAD_REQUEST";

    return ResponseHandler.sendError(
      res,
      (err as any).message || "Bad Request",
      null,
      errorCode,
      statusCode
    );
  }

  // Unknown / unexpected error. Never leak internals to the client.
  if (process.env.APP_ENV !== "production") {
    console.error("Unhandled error:", err);
  }

  // Any other failure on an authenticated route is reflected on the account.
  const userId = (getRequest() as any)?.userId;
  if (userId) {
    void AccountStatusService.markFailure(userId).catch(() => undefined);
  }

  return ResponseHandler.sendError(
    res,
    "Internal Server Error",
    null,
    "INTERNAL_ERROR",
    500
  );
};
