import { prisma } from "@ai-rankers/db";
import { SalesIntakePage } from "../../../components/sales-intake-page";
import { getWorkspaceSettings } from "../../../lib/admin-settings";
import { requireAdminAccess } from "../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function SalesIntakeRoute() {
  const access = await requireAdminAccess();
  const [settings, submissions, salesAgents] = await Promise.all([
    getWorkspaceSettings(),
    prisma.salesIntakeSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.user.findMany({ where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
  ]);
  const userIds = [...new Set(submissions.flatMap((submission) => [submission.salesOwnerId, submission.reviewedById].filter((id): id is string => Boolean(id))))];
  const users = userIds.length ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }) : [];
  const userMap = new Map(users.map((user) => [user.id, user]));

  return <SalesIntakePage defaultTimezone={settings.defaultTimezone} defaultSalesAgentId={access.user?.id ?? salesAgents[0]?.id ?? ""} salesAgents={salesAgents} initialSubmissions={submissions.map((submission) => ({ id: submission.id, businessName: submission.businessName, websiteUrl: submission.websiteUrl, contactFirstName: submission.contactFirstName, contactLastName: submission.contactLastName, contactEmail: submission.contactEmail, contactJobTitle: submission.contactJobTitle, businessPhone: submission.businessPhone, businessHours: submission.businessHours, addressLine1: submission.addressLine1, addressLine2: submission.addressLine2, addressCity: submission.addressCity, addressState: submission.addressState, addressPostalCode: submission.addressPostalCode, addressCountry: submission.addressCountry, serviceArea: submission.serviceArea, serviceAreaState: submission.serviceAreaState, serviceAreaCities: submission.serviceAreaCities, timezone: submission.timezone, reportingPackage: submission.reportingPackage, googleAccess: submission.googleAccess, salesTeam: submission.salesTeam, salesAgentName: submission.salesAgentName, clientNotes: submission.clientNotes, internalNotes: submission.internalNotes, status: submission.status, reviewNote: submission.reviewNote, reviewedAt: submission.reviewedAt?.toISOString() ?? null, createdClientId: submission.createdClientId, createdAt: submission.createdAt.toISOString(), salesOwner: userMap.get(submission.salesOwnerId) ?? null, reviewer: submission.reviewedById ? userMap.get(submission.reviewedById) ?? null : null }))} />;
}
