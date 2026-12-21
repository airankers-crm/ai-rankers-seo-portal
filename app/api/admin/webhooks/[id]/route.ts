import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../lib/auth/access";
import { encryptSecret } from "../../../../../lib/security/encryption";
import { WEBHOOK_EVENTS } from "../../../../../lib/webhooks/events";
import { parseBody } from "../../../../../lib/validation/parse-body";

const updateWebhookSchema = z.object({
  url: z.string().trim().optional(),
  description: z.string().trim().max(200).optional(),
  events: z.array(z.string()).optional(),
  clientId: z.string().nullable().optional(),
  active: z.boolean().optional(),
  rotateSecret: z.boolean().optional(),
});

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await params;
  const endpoint = await prisma.webhookEndpoint.findUnique({
    where: { id },
    select: {
      id: true,
      url: true,
      description: true,
      events: true,
      clientId: true,
      active: true,
      consecutiveFailures: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!endpoint) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json(endpoint);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.webhookEndpoint.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const parsed = await parseBody(request, updateWebhookSchema);
  if (!parsed.success) return parsed.response;
  const body = parsed.data;

  const data: Record<string, unknown> = {};

  if (body.url !== undefined) {
    const url = body.url;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && !(parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
        return NextResponse.json({ error: "Webhook URL must use HTTPS." }, { status: 400 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
    }
    data.url = url;
  }

  if (body.events !== undefined) {
    const events = body.events.filter((e) => (WEBHOOK_EVENTS as readonly string[]).includes(e));
    if (events.length === 0) return NextResponse.json({ error: "At least one event is required." }, { status: 400 });
    data.events = events;
  }

  if (body.description !== undefined) data.description = body.description || null;
  if (body.clientId !== undefined) data.clientId = body.clientId || null;
  if (body.active !== undefined) {
    data.active = body.active;
    if (body.active) data.consecutiveFailures = 0;
  }

  let newSecret: string | undefined;
  if (body.rotateSecret) {
    newSecret = randomBytes(32).toString("base64url");
    data.encryptedSecret = encryptSecret(newSecret);
  }

  const updated = await prisma.webhookEndpoint.update({ where: { id }, data });

  await prisma.auditLog.create({
    data: {
      actorId: access.user.id,
      action: "WEBHOOK_ENDPOINT_UPDATED",
      entityType: "WebhookEndpoint",
      entityId: id,
      after: data as Record<string, string | number | boolean | string[] | null>,
    },
  });

  const result: Record<string, unknown> = { ...updated };
  if (newSecret) result.secret = newSecret;
  return NextResponse.json(result);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.webhookEndpoint.findUnique({ where: { id }, select: { id: true, url: true } });
  if (!existing) return NextResponse.json({ error: "Not found." }, { status: 404 });

  await prisma.webhookEndpoint.delete({ where: { id } });

  await prisma.auditLog.create({
    data: {
      actorId: access.user.id,
      action: "WEBHOOK_ENDPOINT_DELETED",
      entityType: "WebhookEndpoint",
      entityId: id,
      before: { url: existing.url },
    },
  });

  return NextResponse.json({ deleted: true });
}
