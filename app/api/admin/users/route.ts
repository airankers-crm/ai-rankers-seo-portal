import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const validRoles = ["SUPER_ADMIN", "ADMIN", "CLIENT"] as const;

const _POST = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });
  if (access.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Only a super admin can create users." }, { status: 403 });

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = typeof body?.role === "string" ? body.role : "";
  const clientId = typeof body?.clientId === "string" ? body.clientId.trim() || null : null;

  if (!name || name.length > 120) return NextResponse.json({ error: "Name is required (max 120 characters)." }, { status: 400 });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  if (!validRoles.includes(role as (typeof validRoles)[number])) return NextResponse.json({ error: "Choose a valid role." }, { status: 400 });

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });

  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
    if (!client) return NextResponse.json({ error: "Selected client workspace not found." }, { status: 404 });
  }

  const user = await prisma.$transaction(async (transaction) => {
    const created = await transaction.user.create({
      data: {
        name,
        email,
        role: role as (typeof validRoles)[number],
        clientId: role === "CLIENT" ? clientId : null,
        status: "ACTIVE",
        allClients: role === "SUPER_ADMIN",
      },
      include: { client: { select: { id: true, businessName: true } } },
    });
    await transaction.auditLog.create({
      data: { actorId: access.user!.id, clientId: created.clientId, action: "USER_CREATED", entityType: "User", entityId: created.id, after: { name, email, role } },
    });
    return created;
  });

  return NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role, status: user.status, hasAuthAccount: false, portalPasswordUpdatedAt: null, allowedScreens: user.allowedScreens, client: user.client },
  }, { status: 201 });
};
export const POST = withErrorHandler(_POST);

const _GET = async () => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required to view users." }, { status: 401 });
  }

  const where = access.user.allClients
    ? {}
    : {
        clientId: {
          in: [
            ...(access.user.clientId ? [access.user.clientId] : []),
            ...await prisma.clientAdmin
              .findMany({ where: { userId: access.user.id }, select: { clientId: true } })
              .then((a) => a.map((r) => r.clientId)),
          ],
        },
      };

  const users = await prisma.user.findMany({
    where,
    orderBy: [{ status: "asc" }, { name: "asc" }],
    select: { id: true, email: true, name: true, role: true, status: true, authUserId: true, portalPasswordUpdatedAt: true, allowedScreens: true, client: { select: { id: true, businessName: true } } },
  });

  return NextResponse.json({ users: users.map(({ authUserId, portalPasswordUpdatedAt, ...user }) => ({ ...user, hasAuthAccount: Boolean(authUserId), portalPasswordUpdatedAt: portalPasswordUpdatedAt?.toISOString() ?? null })) });
};
export const GET = withErrorHandler(_GET);
