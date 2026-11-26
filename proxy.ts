import { NextRequest, NextResponse } from "next/server";
import { getAuth, isAuthConfigured, requiresProductionAuth } from "./lib/auth/server";
import { isSameOriginRequest } from "./lib/security/origin";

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
  "/privacy",
  "/terms",
  "/api/auth/redirect",
  "/api/client-intake",
  "/api/health/db",
  "/api/cron/google-sync",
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

  // Auth provider callbacks own their own request validation. All application
  // mutations must prove they originated from this portal to reduce CSRF risk.
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/") && stateChangingMethods.has(request.method) && !isSameOriginRequest(request)) {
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
  if (!auth) return NextResponse.next();

  const adminRequest = pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/") || pathname.startsWith("/api/integrations/google");

  return auth.middleware({
    loginUrl: adminRequest ? "/login?audience=admin" : "/login",
    publicRoutes,
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
