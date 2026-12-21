import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const validLifecycles = ["NEW", "CONTACTED", "QUALIFIED", "NURTURE", "CLOSED"] as const;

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

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const firstName = typeof body?.firstName === "string" ? body.firstName.trim() : "";
  const clientId = typeof body?.clientId === "string" ? body.clientId.trim() : "";

  if (!firstName || firstName.length > 100) return NextResponse.json({ error: "First name is required (max 100 characters)." }, { status: 400 });
  if (!clientId) return NextResponse.json({ error: "Client is required." }, { status: 400 });

  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });

  const lifecycle = typeof body?.lifecycle === "string" && validLifecycles.includes(body.lifecycle as (typeof validLifecycles)[number])
    ? (body.lifecycle as (typeof validLifecycles)[number])
    : "NEW";

  const contact = await prisma.contact.create({
    data: {
      clientId,
      firstName,
      lastName: typeof body?.lastName === "string" ? body.lastName.trim() || null : null,
      email: typeof body?.email === "string" ? body.email.trim().toLowerCase() || null : null,
      phone: typeof body?.phone === "string" ? body.phone.trim() || null : null,
      lifecycle,
      source: typeof body?.source === "string" ? body.source.trim() || null : null,
      consentGiven: body?.consentGiven === true,
      consentDate: body?.consentGiven === true ? new Date() : null,
      ownerId: typeof body?.ownerId === "string" ? body.ownerId || null : null,
      notes: typeof body?.notes === "string" ? body.notes.trim() || null : null,
    },
  });

  await prisma.auditLog.create({
    data: { actorId: access.user.id, clientId, action: "CREATE_CONTACT", entityType: "Contact", entityId: contact.id },
  });

  return NextResponse.json({ contact }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
