import { prisma } from "@ai-rankers/db";
import { AdminOperationsPage } from "../../../components/admin-operations";
import { requireAdminAccess } from "../../../lib/auth/access";

export default async function AdminCallsPage() {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return <AdminOperationsPage config={{ activeNav: "Calls & conversations", title: "Calls & conversations", description: "Review connected conversation outcomes without exposing recordings, transcripts, or sensitive details to client users.", sourceLabel: "Conversation data boundary", sourceDescription: "Call and conversation records are not connected. Recording and transcript fields will remain provider-secret until an approved adapter is available.", columns: [{ key: "call", label: "Conversation" }, { key: "direction", label: "Direction" }, { key: "outcome", label: "Outcome" }, { key: "visibility", label: "Visibility" }], filters: [{ key: "direction", label: "Direction", options: ["Inbound", "Outbound"] }], emptyTitle: "No connected conversations", emptyDescription: "A call or conversation provider can populate this queue with safe summaries and verified outcomes.", primaryAction: { label: "View integrations", href: "/admin/integrations" } }} />;
  }

  const where: Record<string, unknown> = {};
  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({ where: { userId: access.user.id }, select: { clientId: true } });
    where.clientId = { in: assignments.map((a) => a.clientId) };
  }

  const calls = await prisma.call.findMany({
    where,
    orderBy: { calledAt: "desc" },
    take: 200,
    include: {
      client: { select: { businessName: true } },
      contact: { select: { firstName: true, lastName: true } },
    },
  });

  const rows = calls.map((c) => ({
    id: c.id,
    call: c.contact ? `${c.contact.firstName} ${c.contact.lastName ?? ""}`.trim() : c.summary?.slice(0, 40) || "Call record",
    direction: c.direction.charAt(0) + c.direction.slice(1).toLowerCase(),
    outcome: c.outcome.charAt(0) + c.outcome.slice(1).toLowerCase(),
    visibility: c.visibility,
  }));

  return <AdminOperationsPage config={{ activeNav: "Calls & conversations", title: "Calls & conversations", description: "Review connected conversation outcomes without exposing recordings, transcripts, or sensitive details to client users.", sourceLabel: "Live call records", sourceDescription: "Call records loaded from the CRM database. No recordings or transcripts are stored.", columns: [{ key: "call", label: "Conversation" }, { key: "direction", label: "Direction" }, { key: "outcome", label: "Outcome" }, { key: "visibility", label: "Visibility" }], rows, filters: [{ key: "direction", label: "Direction", options: ["Inbound", "Outbound"] }], emptyTitle: "No call records yet", emptyDescription: "Call records will appear here as they are created or imported from a connected provider.", primaryAction: { label: "View integrations", href: "/admin/integrations" } }} />;
}
