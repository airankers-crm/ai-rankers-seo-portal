import { prisma } from "@ai-rankers/db";
import { SalesAttributionPage, type SalesAttributionRow } from "../../../../components/sales-attribution-page";
import { requireAdminAccess } from "../../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function SalesAttributionRoute() {
  const access = await requireAdminAccess();
  const isGlobalAdmin = !access.user || access.user.role === "SUPER_ADMIN" || access.user.allClients;
  const assignedClientIds = isGlobalAdmin || !access.user
    ? []
    : (await prisma.clientAdmin.findMany({ where: { userId: access.user.id }, select: { clientId: true } })).map((assignment) => assignment.clientId);
  const clientWhere = isGlobalAdmin ? {} : { admins: { some: { userId: access.user!.id } } };
  const submissionWhere = isGlobalAdmin
    ? {}
    : { OR: [{ salesOwnerId: access.user!.id }, ...(assignedClientIds.length ? [{ createdClientId: { in: assignedClientIds } }] : [])] };
  const [submissions, clients, salesAgents] = await Promise.all([
    prisma.salesIntakeSubmission.findMany({
      where: submissionWhere,
      orderBy: { createdAt: "desc" },
      select: { id: true, businessName: true, contactEmail: true, salesOwnerId: true, salesAgentName: true, status: true, createdAt: true, createdClientId: true },
    }),
    prisma.client.findMany({
      where: clientWhere,
      orderBy: { createdAt: "desc" },
      select: { id: true, businessName: true, contactEmail: true, salesAgentId: true, status: true, createdAt: true, salesAgent: { select: { name: true, email: true } } },
    }),
    prisma.user.findMany({
      where: { role: { in: ["SUPER_ADMIN", "ADMIN"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
  ]);
  const ownedAgentIds = [...new Set(submissions.map((submission) => submission.salesOwnerId))];
  const owners = ownedAgentIds.length
    ? await prisma.user.findMany({ where: { id: { in: ownedAgentIds } }, select: { id: true, name: true, email: true } })
    : [];
  const ownerMap = new Map(owners.map((owner) => [owner.id, owner]));
  const intakeClientIds = new Set(submissions.flatMap((submission) => submission.createdClientId ? [submission.createdClientId] : []));

  const rows: SalesAttributionRow[] = [
    ...submissions.map((submission) => {
      const owner = ownerMap.get(submission.salesOwnerId);
      return {
        id: `intake-${submission.id}`,
        businessName: submission.businessName,
        contactEmail: submission.contactEmail,
        salesAgentId: submission.salesOwnerId,
        salesAgentName: owner?.name ?? submission.salesAgentName ?? "Unavailable",
        salesAgentEmail: owner?.email ?? "",
        source: "Sales intake" as const,
        status: submission.status,
        createdAt: submission.createdAt.toISOString(),
        workspaceId: submission.createdClientId,
      };
    }),
    ...clients.filter((client) => !intakeClientIds.has(client.id)).map((client) => ({
      id: `client-${client.id}`,
      businessName: client.businessName,
      contactEmail: client.contactEmail ?? "No contact email",
      salesAgentId: client.salesAgentId ?? "",
      salesAgentName: client.salesAgent?.name ?? "Unassigned",
      salesAgentEmail: client.salesAgent?.email ?? "",
      source: "Create client" as const,
      status: client.status,
      createdAt: client.createdAt.toISOString(),
      workspaceId: client.id,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return <SalesAttributionPage rows={rows} salesAgents={salesAgents} />;
}
