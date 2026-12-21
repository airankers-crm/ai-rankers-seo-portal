import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../lib/auth/access";
import { revalidateClientPortal } from "../../../../../lib/portal-cache";
import { parseSafeHttpUrl } from "../../../../../lib/security/urls";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../lib/validation/parse-body";

const updateClientSchema = z.object({
  brandMark: z.string().trim().max(3).toUpperCase().optional(),
  brandAccent: z.string().trim().optional(),
  websiteUrl: z.string().trim().optional(),
  contactEmail: z.string().trim().optional().nullable(),
  businessPhone: z.string().trim().max(40).optional().nullable(),
  serviceArea: z.string().trim().max(160).optional().nullable(),
  businessHours: z.string().trim().max(160).optional().nullable(),
  timezone: z.string().trim().optional(),
  hasWebsiteSeo: z.boolean().optional(),
  hasAnalytics: z.boolean().optional(),
  hasGbpSeo: z.boolean().optional(),
  dataMode: z.enum(["MANAGED", "GOOGLE_API"]).optional(),
});

export const dynamic = "force-dynamic";

const _PATCH = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required to update a client." }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.client.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Client workspace not found." }, { status: 404 });

  const parsed = await parseBody(request, updateClientSchema);
  if (!parsed.success) return parsed.response;
  const body = parsed.data;

  let websiteUrl = existing.websiteUrl;
  if (body.websiteUrl !== undefined) {
    websiteUrl = body.websiteUrl ? parseSafeHttpUrl(body.websiteUrl) : null;
    if (body.websiteUrl && !websiteUrl) return NextResponse.json({ error: "Website URL must use a safe http or https URL." }, { status: 400 });
  }

  const contactEmail = body.contactEmail !== undefined ? (body.contactEmail || null) : existing.contactEmail;
  if (contactEmail && !/^\S+@\S+\.\S+$/.test(contactEmail)) {
    return NextResponse.json({ error: "Contact email must be valid." }, { status: 400 });
  }

  const businessPhone = body.businessPhone !== undefined ? (body.businessPhone || null) : existing.businessPhone;
  const serviceArea = body.serviceArea !== undefined ? (body.serviceArea || null) : existing.serviceArea;
  const businessHours = body.businessHours !== undefined ? (body.businessHours || null) : existing.businessHours;

  const brandMark = body.brandMark !== undefined ? (body.brandMark || null) : existing.brandMark;
  const brandAccent = body.brandAccent !== undefined ? (body.brandAccent || existing.brandAccent) : existing.brandAccent;
  if (!/^#[0-9A-Fa-f]{6}$/.test(brandAccent)) {
    return NextResponse.json({ error: "Accent color must be a six-digit hex color." }, { status: 400 });
  }

  const timezone = body.timezone !== undefined ? (body.timezone || existing.timezone) : existing.timezone;
  const hasWebsiteSeo = body.hasWebsiteSeo ?? existing.hasWebsiteSeo;
  const hasAnalytics = body.hasAnalytics ?? existing.hasAnalytics;
  const hasGbpSeo = body.hasGbpSeo ?? existing.hasGbpSeo;
  const requestedDataMode = body.dataMode ?? null;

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
