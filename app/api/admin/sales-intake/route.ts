import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { parseSafeHttpUrl } from "../../../../lib/security/urls";
import { formatBusinessHours, formatServiceArea, GOOGLE_ACCESS_OPTIONS, isBusinessHoursMode, normalizeBusinessHoursSchedule, normalizeRegionValue, normalizeServiceAreaCities, REPORTING_PACKAGE_OPTIONS, validateSalesIntake, type SalesIntakeFormValues } from "../../../../lib/sales-intake";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

const salesIntakeBodySchema = z.object({
  businessName: z.string().optional().default(""),
  websiteUrl: z.string().optional().default(""),
  contactFirstName: z.string().optional().default(""),
  contactLastName: z.string().optional().default(""),
  contactEmail: z.string().optional().default(""),
  contactJobTitle: z.string().optional().default(""),
  secondaryEmail: z.string().optional().default(""),
  secondaryPhone: z.string().optional().default(""),
  reportTimeline: z.string().optional().default(""),
  customServices: z.string().optional().default(""),
  dashboardEmail: z.string().optional().default(""),
  businessPhone: z.string().optional().default(""),
  businessHoursMode: z.string().optional().default("SCHEDULE"),
  businessHoursSchedule: z.unknown().optional(),
  addressLine1: z.string().optional().default(""),
  addressLine2: z.string().optional().default(""),
  addressCity: z.string().optional().default(""),
  addressState: z.string().optional().default(""),
  addressPostalCode: z.string().optional().default(""),
  addressCountry: z.string().optional().default(""),
  serviceAreaState: z.string().optional().default(""),
  serviceAreaCities: z.unknown().optional(),
  timezone: z.string().optional().default(""),
  reportingPackage: z.string().optional().default(""),
  googleAccess: z.string().optional().default(""),
  salesAgentId: z.string().optional().default(""),
  salesTeam: z.string().optional().default(""),
  clientNotes: z.string().optional().default(""),
  internalNotes: z.string().optional().default(""),
  consent: z.boolean().optional().default(false),
}).passthrough();

export const dynamic = "force-dynamic";

function clean(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

const _GET = async () => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required to view sales intake submissions." }, { status: 401 });

  const submissions = await prisma.salesIntakeSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  const userIds = [...new Set(submissions.flatMap((submission) => [submission.salesOwnerId, submission.reviewedById].filter((id): id is string => Boolean(id))) )];
  const users = userIds.length ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }) : [];
  const userMap = new Map(users.map((user) => [user.id, user]));

  return NextResponse.json({ submissions: submissions.map((submission) => ({ ...submission, consentAt: submission.consentAt.toISOString(), reviewedAt: submission.reviewedAt?.toISOString() ?? null, createdAt: submission.createdAt.toISOString(), updatedAt: submission.updatedAt.toISOString(), salesOwner: userMap.get(submission.salesOwnerId) ?? null, reviewer: submission.reviewedById ? userMap.get(submission.reviewedById) ?? null : null })) });
};
export const GET = withErrorHandler(_GET);

const _POST = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required to submit a sales intake form." }, { status: 401 });

  const recentSubmissions = await prisma.salesIntakeSubmission.count({ where: { salesOwnerId: access.user.id, createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (recentSubmissions >= 10) return NextResponse.json({ error: "Please wait before submitting another intake form." }, { status: 429, headers: { "Retry-After": "60" } });

  const parsed = await parseBody(request, salesIntakeBodySchema);
  if (!parsed.success) return parsed.response;
  const body = parsed.data as Partial<SalesIntakeFormValues>;
  const businessHoursMode = isBusinessHoursMode(body?.businessHoursMode) ? body.businessHoursMode : "SCHEDULE";
  const businessHoursSchedule = normalizeBusinessHoursSchedule(body?.businessHoursSchedule);
  const addressCountry = clean(body?.addressCountry, 2).toUpperCase();
  const serviceAreaState = normalizeRegionValue(addressCountry, clean(body?.serviceAreaState, 120));
  const serviceAreaCities = normalizeServiceAreaCities(body?.serviceAreaCities);
  const values: SalesIntakeFormValues = {
    businessName: clean(body?.businessName, 120),
    websiteUrl: clean(body?.websiteUrl, 500),
    contactFirstName: clean(body?.contactFirstName, 80),
    contactLastName: clean(body?.contactLastName, 80),
    contactEmail: clean(body?.contactEmail, 254).toLowerCase(),
    contactJobTitle: clean(body?.contactJobTitle, 120),
    secondaryEmail: clean(body?.secondaryEmail, 254),
    secondaryPhone: clean(body?.secondaryPhone, 40),
    profileLinks: [],
    reportTimeline: clean(body?.reportTimeline, 20) || "MONTHLY",
    customServices: clean(body?.customServices, 2000),
    dashboardEmail: clean(body?.dashboardEmail, 254).toLowerCase(),
    businessPhone: clean(body?.businessPhone, 40),
    businessHours: formatBusinessHours(businessHoursMode, businessHoursSchedule),
    businessHoursMode,
    businessHoursSchedule,
    addressLine1: clean(body?.addressLine1, 160),
    addressLine2: clean(body?.addressLine2, 160),
    addressCity: clean(body?.addressCity, 80),
    addressState: normalizeRegionValue(addressCountry, clean(body?.addressState, 120)),
    addressPostalCode: clean(body?.addressPostalCode, 20),
    addressCountry,
    serviceArea: formatServiceArea(serviceAreaState, serviceAreaCities, addressCountry),
    serviceAreaState,
    serviceAreaCities,
    timezone: clean(body?.timezone, 80),
    reportingPackage: clean(body?.reportingPackage, 40),
    googleAccess: clean(body?.googleAccess, 20),
    salesAgentId: clean(body?.salesAgentId, 80),
    salesAgentName: "",
    salesTeam: clean(body?.salesTeam, 40) || "SALES",
    clientNotes: clean(body?.clientNotes, 4000),
    internalNotes: clean(body?.internalNotes, 4000),
    consent: body?.consent === true,
  };
  const errors = validateSalesIntake(values);
  if (Object.keys(errors).length) return NextResponse.json({ error: "Review the highlighted intake fields.", fields: errors }, { status: 400 });

  const packageOption = REPORTING_PACKAGE_OPTIONS.find((option) => option.value === values.reportingPackage);
  const googleAccessOption = GOOGLE_ACCESS_OPTIONS.find((option) => option.value === values.googleAccess);
  if (!packageOption || !googleAccessOption) return NextResponse.json({ error: "The selected intake options are not valid." }, { status: 400 });

  const duplicate = await prisma.salesIntakeSubmission.findFirst({ where: { contactEmail: values.contactEmail, businessName: values.businessName, status: { in: ["PENDING_REVIEW", "NEEDS_INFORMATION"] } }, select: { id: true } });
  if (duplicate) return NextResponse.json({ error: "An open intake submission already exists for this client email and business." }, { status: 409 });

  const websiteUrl = values.websiteUrl ? parseSafeHttpUrl(values.websiteUrl) : null;
  if (values.websiteUrl && !websiteUrl) return NextResponse.json({ error: "Website URL must use a safe http or https URL." }, { status: 400 });

  const selectedSalesAgent = values.salesAgentId ? await prisma.user.findFirst({ where: { id: values.salesAgentId, role: { in: ["SUPER_ADMIN", "ADMIN"] }, status: "ACTIVE" }, select: { id: true, name: true } }) : null;
  const salesOwnerId = selectedSalesAgent?.id ?? access.user.id;

  const submission = await prisma.$transaction(async (transaction) => {
    const created = await transaction.salesIntakeSubmission.create({
      data: {
        businessName: values.businessName,
        websiteUrl,
        contactFirstName: values.contactFirstName,
        contactLastName: values.contactLastName,
        contactEmail: values.contactEmail,
        contactJobTitle: values.contactJobTitle || null,
        businessPhone: values.businessPhone,
        businessHours: values.businessHours,
        serviceArea: values.serviceArea || null,
        addressLine1: values.addressLine1 || null,
        addressLine2: values.addressLine2 || null,
        addressCity: values.addressCity || null,
        addressState: values.addressState || null,
        addressPostalCode: values.addressPostalCode || null,
        addressCountry: values.addressCountry,
        serviceAreaState: values.serviceAreaState || null,
        serviceAreaCities: values.serviceAreaCities.length ? values.serviceAreaCities.join(", ") : null,
        timezone: values.timezone,
        reportingPackage: packageOption.value,
        googleAccess: googleAccessOption.value as "NOT_NOW" | "GA4" | "GSC" | "GBP" | "ALL",
        salesTeam: values.salesTeam,
        salesAgentName: selectedSalesAgent?.name ?? null,
        clientNotes: values.clientNotes || null,
        internalNotes: values.internalNotes || null,
        consentAt: new Date(),
        salesOwnerId,
      },
    });
    await transaction.auditLog.create({ data: { actorId: access.user!.id, action: "SALES_INTAKE_SUBMITTED", entityType: "SalesIntakeSubmission", entityId: created.id, after: { businessName: created.businessName, contactEmail: created.contactEmail, reportingPackage: created.reportingPackage, googleAccess: created.googleAccess } } });
    return created;
  });

  return NextResponse.json({ submission: { id: submission.id, status: submission.status, createdAt: submission.createdAt.toISOString() } }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
