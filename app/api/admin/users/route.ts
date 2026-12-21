import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const validRoles = ["SUPER_ADMIN", "ADMIN", "CLIENT"] as const;

const createUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120, "Name must be 120 characters or fewer."),
  email: z.string().trim().toLowerCase().email("A valid email address is required."),
  role: z.enum(validRoles, { message: "Choose a valid role." }),
  clientId: z.string().trim().optional().default(""),
});

const _POST = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });
  if (access.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Only a super admin can create users." }, { status: 403 });

  const parsed = await parseBody(request, createUserSchema);
  if (!parsed.success) return parsed.response;
  const { name, email, role } = parsed.data;
  const clientId = parsed.data.clientId || null;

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
        role,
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
