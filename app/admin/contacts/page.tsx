import { prisma } from "@ai-rankers/db";
import { AdminOperationsPage } from "../../../components/admin-operations";
import { requireAdminAccess } from "../../../lib/auth/access";

export default async function AdminContactsPage() {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return <AdminOperationsPage config={{ activeNav: "Contacts", title: "Contacts", description: "Keep people, consent, ownership, and last activity ready for a connected SEO outcomes CRM.", sourceLabel: "Contact data boundary", sourceDescription: "The current database does not yet contain first-party contact records. The empty state prevents presentation data from being mistaken for live CRM contacts.", columns: [{ key: "name", label: "Contact" }, { key: "client", label: "Client / location" }, { key: "lifecycle", label: "Lifecycle" }, { key: "owner", label: "Owner" }], filters: [{ key: "lifecycle", label: "Lifecycle", options: ["New", "Contacted", "Qualified", "Nurture"] }], emptyTitle: "Contacts are ready for connection", emptyDescription: "Connect a form, call, or CRM source—or create a contact from the first verified inquiry.", primaryAction: { label: "Review data sources", href: "/admin/integrations" } }} />;
  }

  const where: Record<string, unknown> = {};
  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({ where: { userId: access.user.id }, select: { clientId: true } });
    where.clientId = { in: assignments.map((a) => a.clientId) };
  }

  const contacts = await prisma.contact.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      client: { select: { businessName: true } },
      owner: { select: { name: true, email: true } },
    },
  });

  const rows = contacts.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
    client: c.client.businessName,
    lifecycle: c.lifecycle.charAt(0) + c.lifecycle.slice(1).toLowerCase(),
    owner: c.owner?.name || c.owner?.email || "Unassigned",
  }));

  return <AdminOperationsPage config={{ activeNav: "Contacts", title: "Contacts", description: "Keep people, consent, ownership, and last activity ready for a connected SEO outcomes CRM.", sourceLabel: "Live contact records", sourceDescription: "Contact records loaded from the CRM database with consent tracking.", columns: [{ key: "name", label: "Contact" }, { key: "client", label: "Client / location" }, { key: "lifecycle", label: "Lifecycle" }, { key: "owner", label: "Owner" }], rows, filters: [{ key: "lifecycle", label: "Lifecycle", options: ["New", "Contacted", "Qualified", "Nurture"] }], emptyTitle: "No contacts yet", emptyDescription: "Contacts will appear here as they are created or imported from connected form, call, or CRM sources.", primaryAction: { label: "Review data sources", href: "/admin/integrations" } }} />;
}
