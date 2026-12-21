import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _GET = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ rows: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status");

  const where: Record<string, unknown> = {};

  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({
      where: { userId: access.user.id },
      select: { clientId: true },
    });
    where.clientId = { in: assignments.map((a) => a.clientId) };
  }

  if (status) {
    const statusMap: Record<string, string> = { Active: "ACTIVE", Achieved: "ACHIEVED", Paused: "PAUSED", Archived: "ARCHIVED" };
    if (statusMap[status]) where.status = statusMap[status];
  }

  const goals = await prisma.goal.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      client: { select: { businessName: true } },
      metric: { select: { name: true, valueFormat: true } },
    },
  });

  return NextResponse.json({
    rows: goals.map((g) => ({
      id: g.id,
      goal: g.name,
      client: g.client.businessName,
      metric: g.metric?.name ?? "Manual",
      target: g.target.toString(),
      condition: g.condition,
      startDate: g.startDate.toISOString(),
      endDate: g.endDate.toISOString(),
      status: g.status.charAt(0) + g.status.slice(1).toLowerCase(),
    })),
  }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);
