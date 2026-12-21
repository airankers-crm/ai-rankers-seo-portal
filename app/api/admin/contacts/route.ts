import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const validLifecycles = ["NEW", "CONTACTED", "QUALIFIED", "NURTURE", "CLOSED"] as const;

const createContactSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(100, "First name must be 100 characters or fewer."),
  lastName: z.string().trim().optional().default(""),
  clientId: z.string().trim().min(1, "Client is required."),
  email: z.string().trim().toLowerCase().optional().default(""),
  phone: z.string().trim().optional().default(""),
  lifecycle: z.enum(validLifecycles).optional().default("NEW"),
  source: z.string().trim().optional().default(""),
  consentGiven: z.boolean().optional().default(false),
  ownerId: z.string().optional().default(""),
  notes: z.string().trim().optional().default(""),
});

const _GET = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ rows: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const url = new URL(request.url);
  const lifecycle = url.searchParams.get("lifecycle");

  const where: Record<string, unknown> = {};

  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({
      where: { userId: access.user.id },
      select: { clientId: true },
    });
    where.clientId = { in: assignments.map((a) => a.clientId) };
  }

  if (lifecycle) {
    const lcMap: Record<string, string> = { New: "NEW", Contacted: "CONTACTED", Qualified: "QUALIFIED", Nurture: "NURTURE", Closed: "CLOSED" };
    if (lcMap[lifecycle]) where.lifecycle = lcMap[lifecycle];
  }

  const contacts = await prisma.contact.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      client: { select: { businessName: true } },
      owner: { select: { name: true, email: true } },
    },
  });

  return NextResponse.json({
    rows: contacts.map((c) => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
      "client / location": c.client.businessName,
      lifecycle: c.lifecycle.charAt(0) + c.lifecycle.slice(1).toLowerCase(),
      owner: c.owner?.name || c.owner?.email || "Unassigned",
    })),
  }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);

const _POST = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });
  }

  const parsed = await parseBody(request, createContactSchema);
  if (!parsed.success) return parsed.response;
  const { firstName, lastName, clientId, email, phone, lifecycle, source, consentGiven, ownerId, notes } = parsed.data;

  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });

  const contact = await prisma.contact.create({
    data: {
      clientId,
      firstName,
      lastName: lastName || null,
      email: email || null,
      phone: phone || null,
      lifecycle,
      source: source || null,
      consentGiven,
      consentDate: consentGiven ? new Date() : null,
      ownerId: ownerId || null,
      notes: notes || null,
    },
  });

  await prisma.auditLog.create({
    data: { actorId: access.user.id, clientId, action: "CREATE_CONTACT", entityType: "Contact", entityId: contact.id },
  });

  return NextResponse.json({ contact }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
