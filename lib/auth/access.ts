import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@ai-rankers/db";
import type { Role, User } from "@prisma/client";
import { getSession, isAuthConfigured, requiresProductionAuth } from "./server";

const DEMO_COOKIE = "demo_session";
const DEMO_TOKEN = process.env.DEMO_SESSION_TOKEN || "ai-rankers-demo-2026";

export async function isDemoSession(): Promise<boolean> {
  try {
    const jar = await cookies();
    return jar.get(DEMO_COOKIE)?.value === DEMO_TOKEN;
  } catch {
    return false;
  }
}

export async function getCurrentAppUser(): Promise<User | null> {
  const session = await getSession();
  const authUser = session?.user;
  if (!authUser) return null;

  const existingByAuthId = await prisma.user.findUnique({ where: { authUserId: authUser.id } });
  const existingByEmail = existingByAuthId ? null : await prisma.user.findUnique({ where: { email: authUser.email } });
  const existing = existingByAuthId ?? existingByEmail;

  if (existing) {
    // An already-linked local account must never be rebound solely because a
    // different auth identity presents the same email address. An unlinked
    // local record may only be linked after the auth provider verifies email ownership.
    if (existing.authUserId && existing.authUserId !== authUser.id) return null;
    if (existingByEmail && !existing.authUserId && authUser.emailVerified !== true) return null;
    if (existing.authUserId !== authUser.id || (authUser.name && existing.name !== authUser.name)) {
      return prisma.user.update({
        where: { id: existing.id },
        data: { ...(existing.authUserId ? {} : { authUserId: authUser.id }), ...(authUser.name ? { name: authUser.name } : {}) },
      });
    }
    return existing;
  }

  return prisma.user.create({
    data: {
      authUserId: authUser.id,
      email: authUser.email,
      name: authUser.name || authUser.email.split("@")[0],
      role: "CLIENT",
      status: "ACTIVE",
    },
  });
}

function redirectForAuthFailure(scope: "portal" | "admin", reason: "configuration" | "disabled" | "pending" | "workspace_unavailable") {
  const separator = scope === "admin" ? "&" : "?";
  const loginPath = scope === "admin" ? "/login?audience=admin" : "/login";
  redirect(`${loginPath}${separator}error=auth_${reason}`);
}

function requireActiveUser(user: User, scope: "portal" | "admin") {
  if (user.status === "DISABLED") redirectForAuthFailure(scope, "disabled");
  if (user.status !== "ACTIVE") redirectForAuthFailure(scope, "pending");
}

export async function requirePortalAccess() {
  if (await isDemoSession()) {
    return { user: null, preview: true };
  }

  if (!isAuthConfigured()) {
    if (requiresProductionAuth()) redirectForAuthFailure("portal", "configuration");
    return { user: null, preview: true };
  }

  const user = await getCurrentAppUser();
  if (!user) redirect("/login?redirectTo=/portal");
  requireActiveUser(user, "portal");
  if (!user.clientId) redirect(user.role === "CLIENT" ? "/onboarding" : "/admin");
  const client = await prisma.client.findUnique({ where: { id: user.clientId }, select: { status: true } });
  if (!client || client.status !== "ACTIVE") redirectForAuthFailure("portal", "workspace_unavailable");

  return { user, preview: false };
}

export const PORTAL_SCREENS = [
  { id: "overview", label: "Overview", path: "/portal" },
  { id: "website-seo", label: "Website GSC", path: "/portal/website-seo" },
  { id: "analytics", label: "Analytics", path: "/portal/analytics" },
  { id: "gbp", label: "GBP", path: "/portal/gbp" },
  { id: "reports", label: "Reports", path: "/portal/reports" },
  { id: "feedback", label: "Feedback", path: "/portal/feedback" },
  { id: "goals", label: "Goals", path: "/portal/goals" },
  { id: "settings", label: "Settings", path: "/portal/settings" },
] as const;

export type PortalScreenId = (typeof PORTAL_SCREENS)[number]["id"];

export function hasScreenAccess(user: User | null, screenId: PortalScreenId): boolean {
  if (!user) return true;
  if (isAdminRole(user.role)) return true;
  const allowed = user.allowedScreens as string[] | null;
  if (!allowed || allowed.length === 0) return true;
  return allowed.includes(screenId);
}

export async function requireScreenAccess(screenId: PortalScreenId) {
  const access = await requirePortalAccess();
  if (!access.preview && access.user && !hasScreenAccess(access.user, screenId)) {
    redirect("/portal?error=screen_not_allowed");
  }
  return access;
}

const serviceToScreen: Record<string, PortalScreenId> = { website: "website-seo", analytics: "analytics", gbp: "gbp" };

export async function requirePortalService(service: "website" | "analytics" | "gbp") {
  const screenId = serviceToScreen[service];
  const access = await requirePortalAccess();
  if (!access.preview && access.user && screenId && !hasScreenAccess(access.user, screenId)) {
    redirect("/portal?error=screen_not_allowed");
  }
  if (access.preview || !access.user?.clientId) return access;

  const client = await prisma.client.findUnique({
    where: { id: access.user.clientId },
    select: { hasWebsiteSeo: true, hasAnalytics: true, hasGbpSeo: true },
  });
  const enabled = service === "website" ? client?.hasWebsiteSeo : service === "analytics" ? client?.hasAnalytics : client?.hasGbpSeo;
  if (!enabled) redirect(`/portal?error=service_not_enabled&service=${service}`);
  return access;
}

export async function requireAdminAccess() {
  if (!isAuthConfigured()) {
    if (requiresProductionAuth()) redirectForAuthFailure("admin", "configuration");
    return { user: null, preview: true };
  }

  const user = await getCurrentAppUser();
  if (!user) redirect("/login?audience=admin&redirectTo=/admin");
  requireActiveUser(user, "admin");
  if (!isAdminRole(user.role)) redirect("/portal");

  return { user, preview: false };
}

export function isAdminRole(role: Role) {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

/**
 * §4.3 Tenant Isolation — every client-scoped query must derive clientId from
 * the session, never from request params alone. CLIENT users always get their
 * own clientId. ADMIN/SUPER_ADMIN users must either have `allClients` or be
 * assigned to the requested client via ClientAdmin.
 *
 * Returns `{ clientId }` on success, throws/redirects on failure.
 */
export async function requireClientScope(
  user: User,
  requestedClientId?: string,
): Promise<{ clientId: string }> {
  if (user.role === "CLIENT") {
    if (!user.clientId) {
      throw new ClientScopeError("Client user has no assigned workspace.", 403);
    }
    if (requestedClientId && requestedClientId !== user.clientId) {
      throw new ClientScopeError("Not found.", 404);
    }
    return { clientId: user.clientId };
  }

  if (!isAdminRole(user.role)) {
    throw new ClientScopeError("Insufficient permissions.", 403);
  }

  const clientId = requestedClientId ?? user.clientId;
  if (!clientId) {
    throw new ClientScopeError("Client context is required.", 400);
  }

  if (user.allClients) {
    const exists = await prisma.client.findUnique({
      where: { id: clientId },
      select: { id: true },
    });
    if (!exists) throw new ClientScopeError("Not found.", 404);
    return { clientId };
  }

  const assignment = await prisma.clientAdmin.findUnique({
    where: { clientId_userId: { clientId, userId: user.id } },
    select: { clientId: true },
  });
  if (!assignment) throw new ClientScopeError("Not found.", 404);

  return { clientId };
}

/**
 * Checks that an admin user has access to a specific client. Use in admin API
 * routes that operate on a single client. Returns the validated clientId.
 */
export async function requireAdminClientAccess(
  user: User,
  clientId: string,
): Promise<{ clientId: string }> {
  if (!isAdminRole(user.role)) {
    throw new ClientScopeError("Admin access required.", 403);
  }

  if (user.allClients) {
    const exists = await prisma.client.findUnique({
      where: { id: clientId },
      select: { id: true },
    });
    if (!exists) throw new ClientScopeError("Not found.", 404);
    return { clientId };
  }

  const assignment = await prisma.clientAdmin.findUnique({
    where: { clientId_userId: { clientId, userId: user.id } },
    select: { clientId: true },
  });
  if (!assignment) throw new ClientScopeError("Not found.", 404);

  return { clientId };
}

export class ClientScopeError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ClientScopeError";
    this.statusCode = statusCode;
  }
}
