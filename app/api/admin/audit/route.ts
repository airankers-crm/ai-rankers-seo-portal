import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _GET = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ rows: [], total: 0 }, { headers: { "Cache-Control": "no-store" } });
  }

  const url = new URL(request.url);
  const scope = url.searchParams.get("scope");
  const actor = url.searchParams.get("actor");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 50, 1), 200);

  const where: Record<string, unknown> = {};

  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({
      where: { userId: access.user.id },
      select: { clientId: true },
    });
    where.OR = [
      { clientId: { in: assignments.map((a) => a.clientId) } },
      { clientId: null },
    ];
  }

  if (scope) {
    const scopeMap: Record<string, string[]> = {
      Workspace: ["WorkspaceSettings"],
      Integration: ["GoogleIntegration"],
      Report: ["Report", "DashboardVersion"],
      Access: ["User"],
      CRM: ["Goal", "GoalAnnotation", "Task", "Activity", "Appointment", "Call", "Contact"],
      Client: ["Client"],
    };
    if (scopeMap[scope]) where.entityType = { in: scopeMap[scope] };
  }

  if (actor) where.actorId = actor;
  if (from) where.createdAt = { ...((where.createdAt as object) ?? {}), gte: new Date(from) };
  if (to) where.createdAt = { ...((where.createdAt as object) ?? {}), lte: new Date(to) };

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        actor: { select: { name: true, email: true } },
        client: { select: { businessName: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return NextResponse.json({
    rows: rows.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      actorName: log.actor.name || log.actor.email,
      clientName: log.client?.businessName ?? null,
      before: log.before,
      after: log.after,
      createdAt: log.createdAt.toISOString(),
    })),
    total,
    page,
    pageCount: Math.ceil(total / limit),
  }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);
