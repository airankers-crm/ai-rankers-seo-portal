import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { randomBytes } from "node:crypto";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { encryptSecret } from "../../../../lib/security/encryption";
import { parseSafeHttpUrl } from "../../../../lib/security/urls";
import { WEBHOOK_EVENTS } from "../../../../lib/webhooks/events";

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

  const body = await request.json().catch(() => null) as {
    url?: string;
    description?: string;
    events?: string[];
    clientId?: string | null;
  } | null;

  const rawUrl = body?.url?.trim();
  if (!rawUrl) return NextResponse.json({ error: "URL is required." }, { status: 400 });

  const isDev = process.env.NODE_ENV !== "production";
  const url = parseSafeHttpUrl(rawUrl, { allowLocalhost: isDev });
  if (!url) return NextResponse.json({ error: "Invalid or blocked URL. Webhook URLs must use HTTPS and cannot target internal networks." }, { status: 400 });

  try {
    const parsed = new URL(url);
    if (!isDev && parsed.protocol !== "https:") {
      return NextResponse.json({ error: "Webhook URL must use HTTPS in production." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
  }

  const events = body?.events?.filter((e): e is string => typeof e === "string" && (WEBHOOK_EVENTS as readonly string[]).includes(e));
  if (!events || events.length === 0) {
    return NextResponse.json({ error: "At least one event is required." }, { status: 400 });
  }

  const rawSecret = randomBytes(32).toString("base64url");
  const encryptedSecret = encryptSecret(rawSecret);

  const endpoint = await prisma.webhookEndpoint.create({
    data: {
      url,
      description: body?.description?.trim()?.slice(0, 200) || null,
      events,
      clientId: body?.clientId || null,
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
      after: { url, events, clientId: body?.clientId || null },
    },
  });

  return NextResponse.json({ ...endpoint, secret: rawSecret }, { status: 201 });
}
