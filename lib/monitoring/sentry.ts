/**
 * Lightweight error-tracking utility.
 * When @sentry/nextjs is installed, it forwards errors to Sentry.
 * Otherwise, it logs to console — the app never crashes from missing Sentry.
 */

type SentryLike = {
  captureException: (error: unknown, context?: Record<string, unknown>) => void;
  captureMessage: (message: string, level?: string) => void;
};

let _sentry: SentryLike | null = null;

function getSentry(): SentryLike | null {
  if (_sentry) return _sentry;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    _sentry = require("@sentry/nextjs") as SentryLike;
  } catch {
    _sentry = null;
  }
  return _sentry;
}

export function captureException(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  const sentry = getSentry();
  if (sentry) {
    sentry.captureException(error, context);
  } else {
    console.error("[error-tracking]", error, context);
  }
}

export function captureMessage(
  message: string,
  level: "info" | "warning" | "error" = "info",
): void {
  const sentry = getSentry();
  if (sentry) {
    sentry.captureMessage(message, level);
  } else {
    const logFn = level === "error" ? console.error : level === "warning" ? console.warn : console.info;
    logFn("[error-tracking]", message);
  }
}
