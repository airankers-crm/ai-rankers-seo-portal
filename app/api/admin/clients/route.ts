import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { getWorkspaceSettings } from "../../../../lib/admin-settings";
import { provisionGoogleMetrics, provisionWebsiteGscMetrics } from "../../../../lib/google/provision";
import { parseSafeHttpUrl } from "../../../../lib/security/urls";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _GET = async (request: Request) => {
  await requireAdminAccess();
  const fields = new URL(request.url).searchParams.get("fields");

  const clients = await prisma.client.findMany({
    orderBy: { businessName: "asc" },
    select: fields === "switcher"
      ? { id: true, businessName: true, status: true }
      : { id: true, businessName: true, slug: true, status: true, timezone: true },
  });

  return NextResponse.json(clients, {
    headers: { "Cache-Control": "private, no-store" },
  });
};
export const GET = withErrorHandler(_GET);

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "client";
}

async function getUniqueSlug(baseSlug: string) {
  let candidate = baseSlug;
  let suffix = 2;
  while (await prisma.client.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    const suffixLabel = `-${suffix}`;
    candidate = `${baseSlug.slice(0, 60 - suffixLabel.length)}${suffixLabel}`;
    suffix += 1;
  }
  return candidate;
}

const _POST = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required to create a client." }, { status: 401 });
  }

  const recentClients = await prisma.auditLog.count({ where: { actorId: access.user.id, action: "CLIENT_CREATED", createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (recentClients >= 10) return NextResponse.json({ error: "Please wait before creating more client workspaces." }, { status: 429, headers: { "Retry-After": "60" } });

  const body = await request.json().catch(() => null) as { businessName?: string; websiteUrl?: string; contactEmail?: string; salesAgentId?: string } | null;
  const businessName = body?.businessName?.trim();
  if (!businessName) return NextResponse.json({ error: "Business name is required." }, { status: 400 });
  if (businessName.length < 2) return NextResponse.json({ error: "Business name must be at least 2 characters." }, { status: 400 });
  if (businessName.length > 120) return NextResponse.json({ error: "Business name must be 120 characters or fewer." }, { status: 400 });

  let websiteUrl: string | null = null;
  if (body?.websiteUrl?.trim()) {
    websiteUrl = parseSafeHttpUrl(body.websiteUrl.trim());
    if (!websiteUrl) return NextResponse.json({ error: "Website URL must use a safe http or https URL." }, { status: 400 });
  }

  const contactEmail = body?.contactEmail?.trim() || null;
  if (contactEmail && (contactEmail.length > 254 || !/^\S+@\S+\.\S+$/.test(contactEmail))) {
    return NextResponse.json({ error: "Primary contact email must be valid." }, { status: 400 });
  }

  const salesAgentId = body?.salesAgentId?.trim() || access.user.id;
  const salesAgent = await prisma.user.findFirst({
    where: { id: salesAgentId, role: { in: ["SUPER_ADMIN", "ADMIN"] }, status: "ACTIVE" },
    select: { id: true },
  });
  if (!salesAgent) return NextResponse.json({ error: "Choose an active sales owner." }, { status: 400 });

  const baseSlug = slugify(businessName);
  const slug = await getUniqueSlug(baseSlug);
  const workspaceSettings = await getWorkspaceSettings();

  const client = await prisma.$transaction(async (transaction) => {
    const created = await transaction.client.create({
      data: {
        businessName,
        slug,
        websiteUrl,
        contactEmail,
        salesAgentId: salesAgent.id,
        timezone: workspaceSettings.defaultTimezone,
        sections: {
          create: [
            { name: "Overview", kind: "OVERVIEW", position: 0 },
            { name: "Website SEO", kind: "WEBSITE", position: 1 },
            { name: "GBP Performance", kind: "GBP", position: 2 },
          ],
        },
        auditLogs: {
          create: {
            actorId: access.user.id,
            action: "CLIENT_CREATED",
            entityType: "Client",
            after: { salesAgentId: salesAgent.id },
          },
        },
      },
    });
    await provisionGoogleMetrics(created.id, transaction);
    await provisionWebsiteGscMetrics(created.id, transaction);
    return created;
  });

  return NextResponse.json({ id: client.id, slug: client.slug }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
