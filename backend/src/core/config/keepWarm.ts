import {
  backendUrl,
  isProduction,
  isTest,
  stripTrailingSlash,
} from "@core/config/environment";

/**
 * Render's free web services sleep after 15 minutes without inbound traffic.
 * This heartbeat sends a request to the service's own public health endpoint
 * during a configurable daily window, which resets that timer.
 *
 * The window defaults to 08:00–23:00 Asia/Kolkata (IST). A single daily GitHub
 * Actions run wakes the service at the start of the window; after that this
 * heartbeat keeps it awake without spending thousands of GitHub Actions minutes.
 */

const truthy = new Set(["1", "true", "yes", "on"]);

/**
 * Last heartbeat outcome, exposed through `/api/health` so operators can
 * confirm the keep-warm loop is running without reading Render logs.
 */
interface KeepWarmState {
  lastPingAt: string | null;
  lastStatus: number | null;
  lastError: string | null;
}

const state: KeepWarmState = {
  lastPingAt: null,
  lastStatus: null,
  lastError: null,
};

export interface KeepWarmConfig {
  enabled: boolean;
  /** Full public health URL, for example https://api.example.com/api/health. */
  url: string;
  timeZone: string;
  startHour: number;
  endHour: number;
  intervalMinutes: number;
}

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return truthy.has(value.trim().toLowerCase());
}

function readInteger(
  value: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function getKeepWarmConfig(): KeepWarmConfig {
  const base = stripTrailingSlash(process.env.KEEP_WARM_URL || backendUrl);

  return {
    // On by default in production; local development and tests stay quiet.
    enabled: readBoolean(process.env.KEEP_WARM_ENABLED, isProduction),
    url: `${base}/api/health`,
    timeZone: (
      process.env.KEEP_WARM_TIMEZONE ||
      process.env.TZ ||
      "Asia/Kolkata"
    ).trim(),
    startHour: readInteger(process.env.KEEP_WARM_START_HOUR, 8, 0, 23),
    endHour: readInteger(process.env.KEEP_WARM_END_HOUR, 23, 1, 24),
    // Never go above 14 minutes: Render sleeps at 15 minutes of inactivity.
    intervalMinutes: readInteger(
      process.env.KEEP_WARM_INTERVAL_MINUTES,
      10,
      5,
      14
    ),
  };
}

/** Current hour (0–23) in the configured time zone, falling back to UTC. */
function currentHour(timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).formatToParts(new Date());
    const value = Number(parts.find((part) => part.type === "hour")?.value);

    return Number.isInteger(value) && value >= 0 && value <= 23
      ? value
      : new Date().getUTCHours();
  } catch {
    // An invalid IANA name must not break the API process.
    return new Date().getUTCHours();
  }
}

export function startKeepWarm(): void {
  if (isTest) return;

  const config = getKeepWarmConfig();
  if (!config.enabled) return;

  let inFlight = false;

  const ping = async (): Promise<void> => {
    if (inFlight) return;

    const hour = currentHour(config.timeZone);
    if (hour < config.startHour || hour >= config.endHour) return;

    inFlight = true;
    state.lastPingAt = new Date().toISOString();
    try {
      const response = await fetch(config.url, {
        method: "GET",
        headers: { "user-agent": "centroid-keep-warm/1.0" },
        signal: AbortSignal.timeout(20_000),
      });

      state.lastStatus = response.status;
      state.lastError = null;

      if (!response.ok) {
        console.warn(`[keep-warm] health check returned ${response.status}`);
      }
    } catch (error) {
      state.lastStatus = null;
      state.lastError =
        error instanceof Error ? error.message : String(error);
      console.warn(`[keep-warm] health check failed: ${state.lastError}`);
    } finally {
      inFlight = false;
    }
  };

  // A deploy or the daily wake-up can happen mid-window, so check immediately.
  void ping();

  const timer = setInterval(
    () => void ping(),
    config.intervalMinutes * 60_000
  );
  // Never hold the process open just for the heartbeat.
  timer.unref();

  console.log(
    `[keep-warm] ${config.startHour}:00-${config.endHour}:00 ${config.timeZone}, every ${config.intervalMinutes} min -> ${config.url}`
  );
}

/** Safe, secret-free snapshot for the public health endpoint. */
export function getKeepWarmStatus() {
  const config = getKeepWarmConfig();

  return {
    enabled: config.enabled && !isTest,
    timezone: config.timeZone,
    window: `${config.startHour}:00-${config.endHour}:00`,
    interval_minutes: config.intervalMinutes,
    last_ping_at: state.lastPingAt,
    last_status: state.lastStatus,
    last_error: state.lastError,
  };
}
