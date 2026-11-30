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
          "Cache-Control": "no-store",
        },
      },
    );
  }

  return null;
}
