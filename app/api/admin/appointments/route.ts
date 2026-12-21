import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { getWorkspaceSettings } from "../../../../lib/admin-settings";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

const createAppointmentSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200, "Title must be 200 characters or fewer."),
  clientId: z.string().trim().min(1, "Client is required."),
  scheduledAt: z.string().min(1, "Scheduled date is required."),
  description: z.string().trim().optional().default(""),
  duration: z.number().min(5).max(480).optional().default(30),
  location: z.string().trim().optional().default(""),
  source: z.string().trim().optional().default(""),
  contactId: z.string().optional().default(""),
});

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
    const statusMap: Record<string, string> = { Booked: "BOOKED", Attended: "ATTENDED", Cancelled: "CANCELLED", "No-show": "NO_SHOW" };
    if (statusMap[status]) where.status = statusMap[status];
  }

  const [settings, appointments] = await Promise.all([
    getWorkspaceSettings(),
    prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: "desc" },
      take: 200,
      include: {
        client: { select: { businessName: true } },
        contact: { select: { firstName: true, lastName: true } },
      },
    }),
  ]);

  return NextResponse.json({
    rows: appointments.map((a) => ({
      id: a.id,
      appointment: a.title,
      "client / location": a.client.businessName + (a.location ? ` · ${a.location}` : ""),
      status: a.status.charAt(0) + a.status.slice(1).toLowerCase().replace("_", "-"),
      time: a.scheduledAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: settings.defaultTimezone }),
    })),
  }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);

const _POST = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });
  }

  const parsed = await parseBody(request, createAppointmentSchema);
  if (!parsed.success) return parsed.response;
  const { title, clientId, description, duration, location, source, contactId } = parsed.data;

  const scheduledAt = new Date(parsed.data.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) return NextResponse.json({ error: "Valid scheduled date is required." }, { status: 400 });

  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });

  const appointment = await prisma.appointment.create({
    data: {
      clientId,
      title,
      description: description || null,
      scheduledAt,
      duration,
      location: location || null,
      source: source || null,
      contactId: contactId || null,
      createdById: access.user.id,
    },
  });

  await prisma.auditLog.create({
    data: { actorId: access.user.id, clientId, action: "CREATE_APPOINTMENT", entityType: "Appointment", entityId: appointment.id },
  });

  return NextResponse.json({ appointment }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
