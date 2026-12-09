import { NextRequest, NextResponse } from "next/server";

type WindowEntry = { count: number; resetAt: number };

const store = new Map<string, WindowEntry>();

const CLEANUP_INTERVAL = 60_000;
let lastCleanup = Date.now();

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function checkRateLimit(
  request: NextRequest,
  options: { key?: string; windowMs?: number; max?: number } = {},
): NextResponse | null {
  const { windowMs = 60_000, max = 60 } = options;
  const ip = getClientIp(request);
  const bucketKey = `${options.key ?? request.nextUrl.pathname}:${ip}`;

  cleanup();

  const now = Date.now();
  const entry = store.get(bucketKey);

  if (!entry || entry.resetAt <= now) {
    store.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return null;
  }

  entry.count++;

  if (entry.count > max) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "X-RateLimit-Limit": String(max),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(entry.resetAt / 1000)),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  return null;
}

export const RATE_LIMITS = {
  auth:      { key: "auth",      windowMs: 60_000,  max: 10  },
  apiWrite:  { key: "api-write", windowMs: 60_000,  max: 40  },
  apiRead:   { key: "api-read",  windowMs: 60_000,  max: 120 },
  page:      { key: "page",      windowMs: 60_000,  max: 60  },
  login:     { key: "login",     windowMs: 300_000, max: 5   },
} as const;
