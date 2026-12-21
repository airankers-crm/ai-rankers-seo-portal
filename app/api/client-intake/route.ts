import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { put } from "@vercel/blob";
import { parseSafeHttpUrl } from "../../../lib/security/urls";
import { formatBusinessHours, formatServiceArea, GOOGLE_ACCESS_OPTIONS, isBusinessHoursMode, normalizeBusinessHoursSchedule, normalizeRegionValue, normalizeServiceAreaCities, REPORT_TIMELINE_OPTIONS, REPORTING_PACKAGE_OPTIONS, validateSalesIntake, type SalesIntakeFormValues } from "../../../lib/sales-intake";
import { withErrorHandler } from "../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

function clean(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanLinks(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .slice(0, 20);
}

async function findRequestOwner() {
  const superAdmin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN", status: "ACTIVE" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  if (superAdmin) return superAdmin;
  return prisma.user.findFirst({ where: { role: "ADMIN", status: "ACTIVE" }, orderBy: { createdAt: "asc" }, select: { id: true } });
}

const _POST = async (request: Request) => {
  const contentType = request.headers.get("content-type") ?? "";
  let body: Partial<SalesIntakeFormValues> | null = null;
  let documentFiles: File[] = [];

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData().catch(() => null);
    if (!formData) return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
    const dataStr = formData.get("data");
    body = typeof dataStr === "string" ? JSON.parse(dataStr) : null;
    documentFiles = formData.getAll("documents").filter((f): f is File => f instanceof File).slice(0, 5);
  } else {
    body = await request.json().catch(() => null) as Partial<SalesIntakeFormValues> | null;
  }
  const businessHoursMode = isBusinessHoursMode(body?.businessHoursMode) ? body.businessHoursMode : "SCHEDULE";
  const businessHoursSchedule = normalizeBusinessHoursSchedule(body?.businessHoursSchedule);
  const addressCountry = clean(body?.addressCountry, 2).toUpperCase();
  const serviceAreaState = normalizeRegionValue(addressCountry, clean(body?.serviceAreaState, 120));
  const serviceAreaCities = normalizeServiceAreaCities(body?.serviceAreaCities);
  const profileLinks = cleanLinks(body?.profileLinks);
  const values: SalesIntakeFormValues = {
    businessName: clean(body?.businessName, 120),
    websiteUrl: clean(body?.websiteUrl, 500),
    contactFirstName: clean(body?.contactFirstName, 80),
    contactLastName: clean(body?.contactLastName, 80),
    contactEmail: clean(body?.contactEmail, 254).toLowerCase(),
    contactJobTitle: clean(body?.contactJobTitle, 120),
    secondaryEmail: clean(body?.secondaryEmail, 254).toLowerCase(),
    secondaryPhone: clean(body?.secondaryPhone, 40),
    profileLinks,
    reportTimeline: REPORT_TIMELINE_OPTIONS.some((o) => o.value === body?.reportTimeline) ? String(body!.reportTimeline) : "MONTHLY",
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
    salesAgentId: "",
    salesAgentName: clean(body?.salesAgentName, 120),
    salesTeam: clean(body?.salesTeam, 40) || "SALES",
    clientNotes: clean(body?.clientNotes, 4000),
    internalNotes: "",
    consent: body?.consent === true,
  };
  const errors = validateSalesIntake(values);
  if (Object.keys(errors).length) return NextResponse.json({ error: "Review the highlighted fields before sending your request.", fields: errors }, { status: 400 });

  const packageOption = REPORTING_PACKAGE_OPTIONS.find((option) => option.value === values.reportingPackage);
  const googleAccessOption = GOOGLE_ACCESS_OPTIONS.find((option) => option.value === values.googleAccess);
  if (!packageOption || !googleAccessOption) return NextResponse.json({ error: "The selected options are not valid." }, { status: 400 });

  const recentSubmissions = await prisma.salesIntakeSubmission.count({ where: { contactEmail: values.contactEmail, createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (recentSubmissions >= 3) return NextResponse.json({ error: "Please wait a moment before sending another request." }, { status: 429, headers: { "Retry-After": "60" } });

  const duplicate = await prisma.salesIntakeSubmission.findFirst({ where: { contactEmail: values.contactEmail, businessName: values.businessName, status: { in: ["PENDING_REVIEW", "NEEDS_INFORMATION"] } }, select: { id: true } });
  if (duplicate) return NextResponse.json({ error: "We already have an open request for this business and email address." }, { status: 409 });

  const websiteUrl = values.websiteUrl ? parseSafeHttpUrl(values.websiteUrl) : null;
  if (values.websiteUrl && !websiteUrl) return NextResponse.json({ error: "Website URL must use a safe http or https URL." }, { status: 400 });

  const owner = await findRequestOwner();
  if (!owner) return NextResponse.json({ error: "The request service is not ready yet. Please contact support." }, { status: 503 });

  let documentUrls: string[] = [];
  if (documentFiles.length > 0) {
    const uploads = await Promise.all(
      documentFiles
        .filter((f) => f.size <= 10 * 1024 * 1024)
        .map(async (file) => {
          const blob = await put(`intake-docs/${Date.now()}-${file.name}`, file, { access: "public" });
          return blob.url;
        }),
    );
    documentUrls = uploads;
  }

  const submission = await prisma.$transaction(async (transaction) => {
    const created = await transaction.salesIntakeSubmission.create({
      data: {
        businessName: values.businessName,
        websiteUrl,
        contactFirstName: values.contactFirstName,
        contactLastName: values.contactLastName,
        contactEmail: values.contactEmail,
        contactJobTitle: values.contactJobTitle || null,
        secondaryEmail: values.secondaryEmail || null,
        secondaryPhone: values.secondaryPhone || null,
        profileLinks: profileLinks.length ? profileLinks.join("\n") : null,
        reportTimeline: values.reportTimeline,
        customServices: values.customServices || null,
        dashboardEmail: values.dashboardEmail || null,
        documentUrls: documentUrls.length ? documentUrls.join("\n") : null,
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
        salesAgentName: values.salesAgentName || null,
        clientNotes: values.clientNotes || null,
        internalNotes: null,
        consentAt: new Date(),
        salesOwnerId: owner.id,
      },
    });
    await transaction.auditLog.create({ data: { actorId: owner.id, action: "PUBLIC_SALES_INTAKE_SUBMITTED", entityType: "SalesIntakeSubmission", entityId: created.id, after: { businessName: created.businessName, contactEmail: created.contactEmail, reportingPackage: created.reportingPackage, googleAccess: created.googleAccess } } });
    return created;
  });

  return NextResponse.json({ submission: { id: submission.id, status: submission.status } }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
