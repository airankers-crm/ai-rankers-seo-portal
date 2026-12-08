import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";

export const dynamic = "force-dynamic";

export async function GET() {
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
}
