import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@ai-rankers/db";
import { AppShell } from "../../../components/app-shell";
import { WebhookManagement } from "../../../components/webhook-management";
import { requireAdminAccess } from "../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function WebhooksPage() {
  const access = await requireAdminAccess();

  const [endpoints, clients] = await Promise.all([
    prisma.webhookEndpoint.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        url: true,
        description: true,
        events: true,
        clientId: true,
        active: true,
        consecutiveFailures: true,
        createdAt: true,
        _count: { select: { deliveries: true } },
      },
    }),
    prisma.client.findMany({ orderBy: { businessName: "asc" }, select: { id: true, businessName: true } }),
  ]);

  return (
    <AppShell mode="admin" activeNav="Webhooks">
      <div className="content webhooks-page">
        <div className="page-heading">
          <div>
            <Link className="back-link" href="/admin"><ArrowLeft size={13} /> Back to workspace overview</Link>
            <p className="eyebrow">Administration</p>
            <h1>Webhooks</h1>
            <p>Send real-time event notifications to external services when things happen in the portal.</p>
          </div>
        </div>
        <WebhookManagement
          initialEndpoints={endpoints.map((e) => ({
            ...e,
            createdAt: e.createdAt.toISOString(),
            deliveryCount: e._count.deliveries,
          }))}
          clients={clients}
          isPreview={access.preview}
        />
      </div>
    </AppShell>
  );
}
