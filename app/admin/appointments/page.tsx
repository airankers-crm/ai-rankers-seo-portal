import { prisma } from "@ai-rankers/db";
import { AdminOperationsPage } from "../../../components/admin-operations";
import { requireAdminAccess } from "../../../lib/auth/access";
import { getWorkspaceSettings } from "../../../lib/admin-settings";

export default async function AdminAppointmentsPage() {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return <AdminOperationsPage config={{ activeNav: "Appointments", title: "Appointments", description: "Track booked, attended, cancelled, and no-show demand events with source and outcome context.", sourceLabel: "Appointment data boundary", sourceDescription: "No booking provider is connected. The surface is intentionally empty rather than showing invented appointments.", columns: [{ key: "appointment", label: "Appointment" }, { key: "client", label: "Client / location" }, { key: "status", label: "Status" }, { key: "time", label: "Time" }], filters: [{ key: "status", label: "Status", options: ["Booked", "Attended", "Cancelled", "No-show"] }], emptyTitle: "No appointments in scope", emptyDescription: "Connect a booking source or call provider to bring verified appointments into the outcome chain.", primaryAction: { label: "View integrations", href: "/admin/integrations" } }} />;
  }

  const where: Record<string, unknown> = {};
  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({ where: { userId: access.user.id }, select: { clientId: true } });
    where.clientId = { in: assignments.map((a) => a.clientId) };
  }

  const [settings, appointments] = await Promise.all([
    getWorkspaceSettings(),
    prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: "desc" },
      take: 200,
      include: { client: { select: { businessName: true } } },
    }),
  ]);

  const rows = appointments.map((a) => ({
    id: a.id,
    appointment: a.title,
    "client / location": a.client.businessName + (a.location ? ` · ${a.location}` : ""),
    status: a.status.charAt(0) + a.status.slice(1).toLowerCase().replace("_", "-"),
    time: a.scheduledAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: settings.defaultTimezone }),
  }));

  return <AdminOperationsPage config={{ activeNav: "Appointments", title: "Appointments", description: "Track booked, attended, cancelled, and no-show demand events with source and outcome context.", sourceLabel: "Live appointment records", sourceDescription: "Appointments loaded from the CRM database, scoped to your assigned clients.", columns: [{ key: "appointment", label: "Appointment" }, { key: "client / location", label: "Client / location" }, { key: "status", label: "Status" }, { key: "time", label: "Time" }], rows, filters: [{ key: "status", label: "Status", options: ["Booked", "Attended", "Cancelled", "No-show"] }], emptyTitle: "No appointments yet", emptyDescription: "Appointments will appear here as they are created or imported from a connected booking provider.", primaryAction: { label: "View integrations", href: "/admin/integrations" } }} />;
}
