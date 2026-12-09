import { NextRequest, NextResponse } from "next/server";

const KNOWN_BAD_BOTS = /bot|crawl|spider|scrape|wget|curl\/|python-requests|httpx|axios\/|node-fetch|go-http|java\/|libwww|scrapy|phantomjs|headlesschrome|selenium|puppeteer|playwright|mechanize|aiohttp|colly|httrack|nikto|sqlmap|nmap|masscan|dirbuster|gobuster|wfuzz|burp|zap|acunetix|nessus|openvas/i;

const SUSPICIOUS_PATTERNS = /\\x|%00|%0a|%0d|\.\.\//i;

const BLOCKED_IPS = new Set<string>();
const STRIKE_STORE = new Map<string, { strikes: number; blockedUntil: number }>();
const STRIKE_THRESHOLD = 5;
const BLOCK_DURATIONS = [60_000, 300_000, 900_000, 3_600_000];

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function addStrike(ip: string): boolean {
  const now = Date.now();
  const record = STRIKE_STORE.get(ip) ?? { strikes: 0, blockedUntil: 0 };
  if (record.blockedUntil > now) return true;

  record.strikes += 1;
  if (record.strikes >= STRIKE_THRESHOLD) {
    const durationIndex = Math.min(Math.floor(record.strikes / STRIKE_THRESHOLD) - 1, BLOCK_DURATIONS.length - 1);
    record.blockedUntil = now + BLOCK_DURATIONS[durationIndex];
    STRIKE_STORE.set(ip, record);
    return true;
  }
  STRIKE_STORE.set(ip, record);
  return false;
}

function isBlocked(ip: string): boolean {
  if (BLOCKED_IPS.has(ip)) return true;
  const record = STRIKE_STORE.get(ip);
  if (!record) return false;
  if (record.blockedUntil > Date.now()) return true;
  return false;
}

const BLOCKED_RESPONSE = NextResponse.json(
  { error: "Access denied." },
  { status: 403, headers: { "Cache-Control": "no-store" } },
);

export function detectBot(request: NextRequest): NextResponse | null {
  const ip = getClientIp(request);

  if (isBlocked(ip)) {
    return BLOCKED_RESPONSE;
  }

  const ua = request.headers.get("user-agent") ?? "";
  const pathname = request.nextUrl.pathname;

  if (!ua || ua.length < 10) {
    addStrike(ip);
    return BLOCKED_RESPONSE;
  }

  if (KNOWN_BAD_BOTS.test(ua)) {
    addStrike(ip);
    return BLOCKED_RESPONSE;
  }

  if (SUSPICIOUS_PATTERNS.test(pathname) || SUSPICIOUS_PATTERNS.test(request.nextUrl.search)) {
    addStrike(ip);
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (pathname.startsWith("/api/") && !request.headers.get("accept")) {
    addStrike(ip);
    return BLOCKED_RESPONSE;
  }

  return null;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of STRIKE_STORE) {
    if (record.blockedUntil < now && now - record.blockedUntil > 3_600_000) {
      STRIKE_STORE.delete(ip);
    }
  }
}, 300_000);
