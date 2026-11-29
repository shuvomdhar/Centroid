// Minimal structured logger. Swap in pino/winston if needed without
// changing the import site.
export const logger = {
  info: (...args: unknown[]) => console.log("[INFO]", ...args),
  warn: (...args: unknown[]) => console.warn("[WARN]", ...args),
  error: (...args: unknown[]) => console.error("[ERROR]", ...args),
  debug: (...args: unknown[]) => {
    if (process.env.APP_ENV !== "production") {
      console.debug("[DEBUG]", ...args);
    }
  },
};
