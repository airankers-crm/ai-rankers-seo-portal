import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { getWorkspaceSettings } from "../../../../lib/admin-settings";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const validDirections = ["INBOUND", "OUTBOUND"] as const;
const validOutcomes = ["ANSWERED", "VOICEMAIL", "MISSED", "BUSY", "FAILED"] as const;

const _GET = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ rows: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const url = new URL(request.url);
  const direction = url.searchParams.get("direction");

  const where: Record<string, unknown> = {};

  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({
      where: { userId: access.user.id },
      select: { clientId: true },
    });
    where.clientId = { in: assignments.map((a) => a.clientId) };
  }

  if (direction) {
    const dirMap: Record<string, string> = { Inbound: "INBOUND", Outbound: "OUTBOUND" };
    if (dirMap[direction]) where.direction = dirMap[direction];
  }

  const [settings, calls] = await Promise.all([
    getWorkspaceSettings(),
    prisma.call.findMany({
      where,
      orderBy: { calledAt: "desc" },
      take: 200,
      include: {
        client: { select: { businessName: true } },
        contact: { select: { firstName: true, lastName: true } },
      },
    }),
  ]);

  return NextResponse.json({
    rows: calls.map((c) => ({
      id: c.id,
      conversation: c.contact ? `${c.contact.firstName} ${c.contact.lastName ?? ""}`.trim() : c.summary?.slice(0, 40) || "Call record",
      direction: c.direction.charAt(0) + c.direction.slice(1).toLowerCase(),
      outcome: c.outcome.charAt(0) + c.outcome.slice(1).toLowerCase(),
      visibility: c.visibility,
    })),
  }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);

const _POST = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const clientId = typeof body?.clientId === "string" ? body.clientId.trim() : "";
  const direction = typeof body?.direction === "string" ? body.direction : "";
  const calledAt = typeof body?.calledAt === "string" ? new Date(body.calledAt) : null;

  if (!clientId) return NextResponse.json({ error: "Client is required." }, { status: 400 });
  if (!validDirections.includes(direction as (typeof validDirections)[number])) return NextResponse.json({ error: "Direction must be INBOUND or OUTBOUND." }, { status: 400 });
  if (!calledAt || Number.isNaN(calledAt.getTime())) return NextResponse.json({ error: "Valid call date is required." }, { status: 400 });

  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });

  const outcome = typeof body?.outcome === "string" && validOutcomes.includes(body.outcome as (typeof validOutcomes)[number])
    ? (body.outcome as (typeof validOutcomes)[number])
    : "ANSWERED";

  const call = await prisma.call.create({
    data: {
      clientId,
      direction: direction as (typeof validDirections)[number],
      outcome,
      summary: typeof body?.summary === "string" ? body.summary.trim() || null : null,
      duration: typeof body?.duration === "number" ? Math.max(0, Math.min(body.duration, 7200)) : null,
      source: typeof body?.source === "string" ? body.source.trim() || null : null,
      visibility: typeof body?.visibility === "string" ? body.visibility.trim() || "Admin only" : "Admin only",
      calledAt,
      contactId: typeof body?.contactId === "string" ? body.contactId || null : null,
      createdById: access.user.id,
    },
  });

  await prisma.auditLog.create({
    data: { actorId: access.user.id, clientId, action: "CREATE_CALL", entityType: "Call", entityId: call.id },
  });

  return NextResponse.json({ call }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
