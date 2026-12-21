import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../lib/auth/access";
import { getWorkspaceSettings } from "../../../../../lib/admin-settings";
import { provisionGoogleMetrics, provisionWebsiteGscMetrics } from "../../../../../lib/google/provision";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../lib/validation/parse-body";

const reviewIntakeSchema = z.object({
  action: z.enum(["APPROVE", "NEEDS_INFORMATION", "REJECT"], { message: "Choose a valid review action." }),
  reviewNote: z.string().trim().max(4000).optional().default(""),
});

export const dynamic = "force-dynamic";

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

function entitlements(reportingPackage: string) {
  switch (reportingPackage) {
    case "GSC": return { hasWebsiteSeo: true, hasAnalytics: false, hasGbpSeo: false };
    case "ANALYTICS": return { hasWebsiteSeo: false, hasAnalytics: true, hasGbpSeo: false };
    case "WEBSITE": return { hasWebsiteSeo: true, hasAnalytics: true, hasGbpSeo: false };
    case "GBP": return { hasWebsiteSeo: false, hasAnalytics: false, hasGbpSeo: true };
    case "ALL": return { hasWebsiteSeo: true, hasAnalytics: true, hasGbpSeo: true };
    default: return { hasWebsiteSeo: false, hasAnalytics: false, hasGbpSeo: false };
  }
}

const _PATCH = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required to review sales intake submissions." }, { status: 401 });

  const { id } = await params;
  const submission = await prisma.salesIntakeSubmission.findUnique({ where: { id } });
  if (!submission) return NextResponse.json({ error: "Sales intake submission not found." }, { status: 404 });

  const parsed = await parseBody(request, reviewIntakeSchema);
  if (!parsed.success) return parsed.response;
  const { action, reviewNote } = parsed.data;
  if ((action === "NEEDS_INFORMATION" || action === "REJECT") && !reviewNote) return NextResponse.json({ error: "Add an internal note for this review decision." }, { status: 400 });
  if (submission.status === "APPROVED" || submission.status === "REJECTED") return NextResponse.json({ error: "This submission has already been finalized." }, { status: 409 });

  if (action !== "APPROVE") {
    const status = action === "REJECT" ? "REJECTED" : "NEEDS_INFORMATION";
    const updated = await prisma.$transaction(async (transaction) => {
      const result = await transaction.salesIntakeSubmission.update({ where: { id }, data: { status, reviewNote, reviewedById: access.user!.id, reviewedAt: new Date() } });
      await transaction.auditLog.create({ data: { actorId: access.user!.id, action: status === "REJECTED" ? "SALES_INTAKE_REJECTED" : "SALES_INTAKE_NEEDS_INFORMATION", entityType: "SalesIntakeSubmission", entityId: id, after: { status, reviewNote } } });
      return result;
    });
    return NextResponse.json({ submission: { id: updated.id, status: updated.status, reviewNote: updated.reviewNote } });
  }

  const workspaceSettings = await getWorkspaceSettings();
  const slug = await getUniqueSlug(slugify(submission.businessName));
  const googleToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(googleToken).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const accessFlags = entitlements(submission.reportingPackage);

  const approved = await prisma.$transaction(async (transaction) => {
    const createdClient = await transaction.client.create({
      data: {
        businessName: submission.businessName,
        slug,
        websiteUrl: submission.websiteUrl,
        contactEmail: submission.contactEmail,
        businessPhone: submission.businessPhone,
        businessHours: submission.businessHours,
        serviceArea: submission.serviceArea,
        salesAgentId: submission.salesOwnerId,
        addressLine1: submission.addressLine1,
        addressLine2: submission.addressLine2,
        addressCity: submission.addressCity,
        addressState: submission.addressState,
        addressPostalCode: submission.addressPostalCode,
        addressCountry: submission.addressCountry,
        serviceAreaState: submission.serviceAreaState,
        serviceAreaCities: submission.serviceAreaCities,
        timezone: submission.timezone || workspaceSettings.defaultTimezone,
        ...accessFlags,
        sections: { create: [{ name: "Overview", kind: "OVERVIEW", position: 0 }, { name: "Website SEO", kind: "WEBSITE", position: 1 }, { name: "GBP Performance", kind: "GBP", position: 2 }] },
        auditLogs: { create: { actorId: access.user!.id, action: "CLIENT_CREATED_FROM_SALES_INTAKE", entityType: "Client" } },
      },
    });
    await provisionGoogleMetrics(createdClient.id, transaction);
    await provisionWebsiteGscMetrics(createdClient.id, transaction);
    const invitation = await transaction.clientInvitation.create({ data: { clientId: createdClient.id, email: submission.contactEmail, role: "CLIENT", tokenHash, expiresAt, invitedById: access.user!.id } });
    const updatedSubmission = await transaction.salesIntakeSubmission.update({ where: { id }, data: { status: "APPROVED", reviewNote: reviewNote || null, reviewedById: access.user!.id, reviewedAt: new Date(), createdClientId: createdClient.id } });
    await transaction.auditLog.create({ data: { clientId: createdClient.id, actorId: access.user!.id, action: "SALES_INTAKE_APPROVED", entityType: "SalesIntakeSubmission", entityId: id, after: { status: "APPROVED", clientId: createdClient.id, invitationId: invitation.id } } });
    return { client: createdClient, invitation, submission: updatedSubmission };
  });

  const inviteUrl = new URL(`/invite/${googleToken}`, request.url).toString();
  return NextResponse.json({ submission: { id: approved.submission.id, status: approved.submission.status, createdClientId: approved.client.id }, invitation: { id: approved.invitation.id, email: approved.invitation.email, expiresAt: approved.invitation.expiresAt.toISOString(), inviteUrl } }, { status: 201 });
};
export const PATCH = withErrorHandler(_PATCH);
