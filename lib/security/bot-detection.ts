import { NextRequest, NextResponse } from "next/server";

const KNOWN_BAD_BOTS = /bot|crawl|spider|scrape|wget|curl\/|python-requests|httpx|axios\/|node-fetch|go-http|java\/|libwww|scrapy|phantomjs|headlesschrome|selenium|puppeteer|playwright|mechanize|aiohttp|colly|httrack|nikto|sqlmap|nmap|masscan|dirbuster|gobuster|wfuzz|burp|zap|acunetix|nessus|openvas|semrush|ahref|mj12|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|anthropic-ai|facebookexternalhit|twitterbot/i;

const SUSPICIOUS_PATTERNS = /\\x|%00|%0a|%0d|\.\.\//i;

// Paths bots commonly probe — instant strike on hit.
const HONEYPOT_PATHS = new Set([
  "/wp-admin", "/wp-login.php", "/wp-content",
  "/xmlrpc.php", "/wp-includes",
  "/.env", "/.git", "/.git/config", "/.git/HEAD",
  "/phpmyadmin", "/pma", "/adminer",
  "/administrator", "/admin.php",
  "/config.php", "/config.yml", "/config.json",
  "/debug", "/trace", "/actuator", "/actuator/health",
  "/server-status", "/server-info",
  "/.aws/credentials", "/.docker",
  "/backup", "/backup.sql", "/db.sql", "/dump.sql",
  "/.htaccess", "/.htpasswd",
  "/cgi-bin", "/shell", "/cmd",
  "/eval", "/exec",
]);

const BLOCKED_IPS = new Set<string>();
const STRIKE_STORE = new Map<string, { strikes: number; blockedUntil: number; firstSeen: number }>();
const STRIKE_THRESHOLD = 5;
const BLOCK_DURATIONS = [60_000, 300_000, 900_000, 3_600_000, 86_400_000];

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function addStrike(ip: string, weight = 1): boolean {
  const now = Date.now();
  const record = STRIKE_STORE.get(ip) ?? { strikes: 0, blockedUntil: 0, firstSeen: now };
  if (record.blockedUntil > now) return true;

  record.strikes += weight;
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

function blockedResponse(retryAfter?: number): NextResponse {
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (retryAfter) headers["Retry-After"] = String(retryAfter);
  return NextResponse.json({ error: "Access denied." }, { status: 403, headers });
}

export function detectBot(request: NextRequest): NextResponse | null {
  const ip = getClientIp(request);

  if (isBlocked(ip)) {
    const record = STRIKE_STORE.get(ip);
    const retryAfter = record ? Math.ceil((record.blockedUntil - Date.now()) / 1000) : 60;
    return blockedResponse(Math.max(retryAfter, 1));
  }

  const ua = request.headers.get("user-agent") ?? "";
  const pathname = request.nextUrl.pathname.toLowerCase();

  // No user-agent or suspiciously short — likely automated.
  if (!ua || ua.length < 10) {
    addStrike(ip);
    return blockedResponse();
  }

  // Known malicious bot signatures.
  if (KNOWN_BAD_BOTS.test(ua)) {
    addStrike(ip);
    return blockedResponse();
  }

  // Path traversal, null bytes, CRLF injection.
  if (SUSPICIOUS_PATTERNS.test(pathname) || SUSPICIOUS_PATTERNS.test(request.nextUrl.search)) {
    addStrike(ip, 2);
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Honeypot trap — bots probing common CMS/server paths get an instant heavy strike.
  if (HONEYPOT_PATHS.has(pathname) || pathname.startsWith("/wp-") || pathname.endsWith(".php")) {
    addStrike(ip, 3);
    return NextResponse.json(
      { error: "Not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  // API calls without Accept header — likely scripted.
  if (pathname.startsWith("/api/") && !request.headers.get("accept")) {
    addStrike(ip);
    return blockedResponse();
  }

  // Overly long URLs — common in fuzzing attacks.
  if (request.nextUrl.href.length > 4096) {
    addStrike(ip);
    return NextResponse.json(
      { error: "URI too long." },
      { status: 414, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Suspicious HTTP methods on non-API routes.
  const method = request.method.toUpperCase();
  if (!pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(method)) {
    addStrike(ip);
    return NextResponse.json(
      { error: "Method not allowed." },
      { status: 405, headers: { "Cache-Control": "no-store", "Allow": "GET, HEAD, OPTIONS" } },
    );
  }

  return null;
}

// Periodic cleanup of expired entries.
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of STRIKE_STORE) {
    if (record.blockedUntil < now && now - record.blockedUntil > 3_600_000) {
      STRIKE_STORE.delete(ip);
    }
  }
}, 300_000);
