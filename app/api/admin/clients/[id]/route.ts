import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../../lib/auth/access";
import { revalidateClientPortal } from "../../../../../lib/portal-cache";
import { parseSafeHttpUrl } from "../../../../../lib/security/urls";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _PATCH = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required to update a client." }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.client.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Client workspace not found." }, { status: 404 });

  const body = await request.json().catch(() => null) as { brandMark?: string; brandAccent?: string; websiteUrl?: string; contactEmail?: string; businessPhone?: string; serviceArea?: string; businessHours?: string; timezone?: string; hasWebsiteSeo?: boolean; hasAnalytics?: boolean; hasGbpSeo?: boolean; dataMode?: string } | null;
  const hasField = (field: string) => Boolean(body && Object.prototype.hasOwnProperty.call(body, field));
  const trimmed = (value: unknown) => typeof value === "string" ? value.trim() : "";
  const requestedDataMode = body?.dataMode === "GOOGLE_API" || body?.dataMode === "MANAGED" ? body.dataMode : null;
  if (body?.dataMode !== undefined && !requestedDataMode) {
    return NextResponse.json({ error: "Data mode must be MANAGED or GOOGLE_API." }, { status: 400 });
  }
  let websiteUrl = existing.websiteUrl;
  if (hasField("websiteUrl")) {
    const rawWebsiteUrl = trimmed(body?.websiteUrl);
    websiteUrl = rawWebsiteUrl ? parseSafeHttpUrl(rawWebsiteUrl) : null;
    if (rawWebsiteUrl && !websiteUrl) return NextResponse.json({ error: "Website URL must use a safe http or https URL." }, { status: 400 });
  }

  const contactEmail = hasField("contactEmail") ? trimmed(body?.contactEmail) || null : existing.contactEmail;
  if (contactEmail && !/^\S+@\S+\.\S+$/.test(contactEmail)) {
    return NextResponse.json({ error: "Contact email must be valid." }, { status: 400 });
  }

  const businessPhone = hasField("businessPhone") ? trimmed(body?.businessPhone).slice(0, 40) || null : existing.businessPhone;
  const serviceArea = hasField("serviceArea") ? trimmed(body?.serviceArea).slice(0, 160) || null : existing.serviceArea;
  const businessHours = hasField("businessHours") ? trimmed(body?.businessHours).slice(0, 160) || null : existing.businessHours;

  const brandMark = hasField("brandMark") ? trimmed(body?.brandMark).slice(0, 3).toUpperCase() || null : existing.brandMark;
  const brandAccent = hasField("brandAccent") ? trimmed(body?.brandAccent) || existing.brandAccent : existing.brandAccent;
  if (!/^#[0-9A-Fa-f]{6}$/.test(brandAccent)) {
    return NextResponse.json({ error: "Accent color must be a six-digit hex color." }, { status: 400 });
  }

  const timezone = hasField("timezone") ? trimmed(body?.timezone) || existing.timezone : existing.timezone;
  const hasWebsiteSeo = hasField("hasWebsiteSeo") && typeof body?.hasWebsiteSeo === "boolean" ? body.hasWebsiteSeo : existing.hasWebsiteSeo;
  const hasAnalytics = hasField("hasAnalytics") && typeof body?.hasAnalytics === "boolean" ? body.hasAnalytics : existing.hasAnalytics;
  const hasGbpSeo = hasField("hasGbpSeo") && typeof body?.hasGbpSeo === "boolean" ? body.hasGbpSeo : existing.hasGbpSeo;

  const updated = await prisma.client.update({
    where: { id },
    data: {
      websiteUrl,
      contactEmail,
      businessPhone,
      serviceArea,
      businessHours,
      brandMark,
      brandAccent,
      timezone,
      hasWebsiteSeo,
      hasAnalytics,
      hasGbpSeo,
      ...(requestedDataMode ? { dataMode: requestedDataMode } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      clientId: updated.id,
      actorId: access.user.id,
      action: "CLIENT_SETTINGS_UPDATED",
      entityType: "Client",
      entityId: updated.id,
      after: { brandMark: updated.brandMark, brandAccent: updated.brandAccent, websiteUrl: updated.websiteUrl, contactEmail: updated.contactEmail, businessPhone: updated.businessPhone, serviceArea: updated.serviceArea, businessHours: updated.businessHours, timezone: updated.timezone, hasWebsiteSeo: updated.hasWebsiteSeo, hasAnalytics: updated.hasAnalytics, hasGbpSeo: updated.hasGbpSeo, ...(requestedDataMode ? { dataMode: updated.dataMode } : {}) },
    },
  });

  revalidateClientPortal(updated.id);

  return NextResponse.json({ id: updated.id, updatedAt: updated.updatedAt });
};
export const PATCH = withErrorHandler(_PATCH);
