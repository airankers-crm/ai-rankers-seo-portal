import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { encryptSecret } from "../../../../lib/security/encryption";
import { parseSafeHttpUrl } from "../../../../lib/security/urls";
import { WEBHOOK_EVENTS } from "../../../../lib/webhooks/events";
import { parseBody } from "../../../../lib/validation/parse-body";

const createWebhookSchema = z.object({
  url: z.string().trim().min(1, "URL is required."),
  description: z.string().trim().max(200).optional().default(""),
  events: z.array(z.string()).min(1, "At least one event is required."),
  clientId: z.string().nullable().optional().default(null),
});

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const endpoints = await prisma.webhookEndpoint.findMany({
    orderBy: { createdAt: "desc" },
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
      _count: { select: { deliveries: true } },
    },
  });

  return NextResponse.json(endpoints);
}

export async function POST(request: Request) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const parsed = await parseBody(request, createWebhookSchema);
  if (!parsed.success) return parsed.response;

  const isDev = process.env.NODE_ENV !== "production";
  const url = parseSafeHttpUrl(parsed.data.url, { allowLocalhost: isDev });
  if (!url) return NextResponse.json({ error: "Invalid or blocked URL. Webhook URLs must use HTTPS and cannot target internal networks." }, { status: 400 });

  try {
    const parsedUrl = new URL(url);
    if (!isDev && parsedUrl.protocol !== "https:") {
      return NextResponse.json({ error: "Webhook URL must use HTTPS in production." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
  }

  const events = parsed.data.events.filter((e) => (WEBHOOK_EVENTS as readonly string[]).includes(e));
  if (events.length === 0) {
    return NextResponse.json({ error: "At least one valid event is required." }, { status: 400 });
  }

  const rawSecret = randomBytes(32).toString("base64url");
  const encryptedSecret = encryptSecret(rawSecret);

  const endpoint = await prisma.webhookEndpoint.create({
    data: {
      url,
      description: parsed.data.description || null,
      events,
      clientId: parsed.data.clientId || null,
      encryptedSecret,
      createdById: access.user.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: access.user.id,
      action: "WEBHOOK_ENDPOINT_CREATED",
      entityType: "WebhookEndpoint",
      entityId: endpoint.id,
      after: { url, events, clientId: parsed.data.clientId || null },
    },
  });

  return NextResponse.json({ ...endpoint, secret: rawSecret }, { status: 201 });
}
