import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { getWorkspaceSettings } from "../../../../lib/admin-settings";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const validDirections = ["INBOUND", "OUTBOUND"] as const;
const validOutcomes = ["ANSWERED", "VOICEMAIL", "MISSED", "BUSY", "FAILED"] as const;

const createCallSchema = z.object({
  clientId: z.string().trim().min(1, "Client is required."),
  direction: z.enum(validDirections, { message: "Direction must be INBOUND or OUTBOUND." }),
  calledAt: z.string().min(1, "Call date is required."),
  outcome: z.enum(validOutcomes).optional().default("ANSWERED"),
  summary: z.string().trim().optional().default(""),
  duration: z.number().min(0).max(7200).optional().nullable(),
  source: z.string().trim().optional().default(""),
  visibility: z.string().trim().optional().default("Admin only"),
  contactId: z.string().optional().default(""),
});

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

  const parsed = await parseBody(request, createCallSchema);
  if (!parsed.success) return parsed.response;
  const { clientId, direction, outcome, summary, duration, source, visibility, contactId } = parsed.data;

  const calledAt = new Date(parsed.data.calledAt);
  if (Number.isNaN(calledAt.getTime())) return NextResponse.json({ error: "Valid call date is required." }, { status: 400 });

  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });

  const call = await prisma.call.create({
    data: {
      clientId,
      direction,
      outcome,
      summary: summary || null,
      duration: duration ?? null,
      source: source || null,
      visibility: visibility || "Admin only",
      calledAt,
      contactId: contactId || null,
      createdById: access.user.id,
    },
  });

  await prisma.auditLog.create({
    data: { actorId: access.user.id, clientId, action: "CREATE_CALL", entityType: "Call", entityId: call.id },
  });

  return NextResponse.json({ call }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
