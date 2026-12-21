import { NextRequest, NextResponse } from "next/server";
import { getAuth, isAuthConfigured, requiresProductionAuth } from "./lib/auth/server";
import { isSameOriginRequest } from "./lib/security/origin";
import { checkRateLimit, RATE_LIMITS } from "./lib/security/rate-limit";
import { detectBot } from "./lib/security/bot-detection";

const publicRoutes = [
  "/",
  "/invite",
  "/accept-invite",
  "/client/login",
  "/client/request-access",
  "/admin/login",
  "/login",
  "/forgot-password",
  "/auth/sign-in",
  "/auth/sign-up",
  "/auth/reset-password",
  "/2fa/verify",
  "/demo",
  "/privacy",
  "/terms",
  "/api/auth/redirect",
  "/api/auth/2fa",
  "/api/demo",
  "/api/client-intake",
  "/api/health",
  "/api/health/db",
  "/api/cron/google-sync",
  "/api/cron/webhooks",
  "/api/cron/audit-cleanup",
  "/offline",
];

const stateChangingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isPublicPath(pathname: string) {
  return publicRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export default function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Public branding and static files must load before auth middleware runs.
  // Otherwise Next/Image receives the login redirect instead of the asset.
  if (!pathname.startsWith("/api/") && /\.[^/]+$/.test(pathname)) {
    return NextResponse.next();
  }

  // Bot and scraper detection — block known bad actors before anything else.
  const botBlocked = detectBot(request);
  if (botBlocked) return botBlocked;

  // Security headers on all responses.
  const securityHeaders = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };

  // Rate-limit login page submissions very tightly (brute-force protection).
  if (pathname === "/login" && request.method === "POST") {
    const limited = checkRateLimit(request, RATE_LIMITS.login);
    if (limited) return limited;
  }

  // Rate-limit auth endpoints (login, signup, password reset).
  if (pathname.startsWith("/api/auth/")) {
    const limited = checkRateLimit(request, RATE_LIMITS.auth);
    if (limited) return limited;
  }

  // Rate-limit API mutations.
  if (pathname.startsWith("/api/") && stateChangingMethods.has(request.method)) {
    const limited = checkRateLimit(request, RATE_LIMITS.apiWrite);
    if (limited) return limited;
  }

  // Rate-limit API reads.
  if (pathname.startsWith("/api/") && !stateChangingMethods.has(request.method)) {
    const limited = checkRateLimit(request, RATE_LIMITS.apiRead);
    if (limited) return limited;
  }

  // Rate-limit page navigation (prevents scraping all pages).
  if (!pathname.startsWith("/api/") && !pathname.startsWith("/_next/")) {
    const limited = checkRateLimit(request, RATE_LIMITS.page);
    if (limited) return limited;
  }

  // Auth provider callbacks own their own request validation. All application
  // mutations must prove they originated from this portal to reduce CSRF risk.
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/") && pathname !== "/api/demo" && stateChangingMethods.has(request.method) && !isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request must originate from the client portal." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  if (requiresProductionAuth() && !isAuthConfigured() && !isPublicPath(pathname)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
    }

    return new NextResponse("Authentication is not configured.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const auth = getAuth();
  if (!auth) {
    const response = NextResponse.next();
    for (const [key, value] of Object.entries(securityHeaders)) response.headers.set(key, value);
    return response;
  }

  const isPortalPath = pathname === "/portal" || pathname.startsWith("/portal/") || pathname.startsWith("/api/portal/");
  const demoToken = process.env.DEMO_SESSION_TOKEN || "ai-rankers-demo-2026";
  const hasDemoCookie = request.cookies.get("demo_session")?.value === demoToken;
  if (isPortalPath && hasDemoCookie) {
    const response = NextResponse.next();
    for (const [key, value] of Object.entries(securityHeaders)) response.headers.set(key, value);
    return response;
  }

  const adminRequest = pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/") || pathname.startsWith("/api/integrations/google");

  const response = auth.middleware({
    loginUrl: adminRequest ? "/login?audience=admin" : "/login",
    publicRoutes,
  })(request);

  if (response instanceof NextResponse) {
    for (const [key, value] of Object.entries(securityHeaders)) response.headers.set(key, value);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
