"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, FileCheck2, Layers3, MessageCircle, PencilLine, Plus, ShieldCheck, TriangleAlert, UsersRound } from "lucide-react";
import { useMemo } from "react";
import { demoClient, demoClients } from "@ai-rankers/core";
import type { DemoClient } from "@ai-rankers/core";
import { AppShell } from "./app-shell";
import { AdminQuickActions } from "./admin-quick-actions";
import { AdminClientHealth, deriveHealth, type ClientHealth } from "./admin-client-health";
import { AdminActivityFeed, type ActivityItem } from "./admin-activity-feed";
import { TableExportActions, TablePagination, useTablePagination } from "./ui/table-tools";
import type { TableExportColumn } from "../lib/table-export";

type AdminSummary = { publishedThisMonth: number };

function AgencyPulse({ clients, summary }: { clients: DemoClient[]; summary: AdminSummary }) {
  const serviceCount = clients.reduce((total, client) => total + client.services.length, 0);
  const needsReview = clients.filter((client) => client.status === "Paused" || (client.draftCount ?? 0) > 0).length;
  const metrics = useMemo(() => [
    { label: "Active client workspaces", value: clients.filter((client) => client.status === "Active").length, icon: UsersRound, tone: "teal" as const, state: "Live records", note: "Active workspaces in this agency" },
    { label: "Published this month", value: summary.publishedThisMonth, icon: FileCheck2, tone: "orange" as const, state: summary.publishedThisMonth ? "Tracked" : "No activity", note: summary.publishedThisMonth ? "Dashboard versions published" : "No versions published this month" },
    { label: "Needs review", value: needsReview, icon: TriangleAlert, tone: "purple" as const, state: needsReview ? "Review queue" : "Clear", note: "Draft sections or paused workspaces" },
    { label: "Visible services", value: serviceCount, icon: Layers3, tone: "blue" as const, state: serviceCount ? "Configured" : "Not configured", note: "Website GSC and GBP programs" },
  ], [clients, needsReview, serviceCount, summary.publishedThisMonth]);

  return <section className="card panel agency-pulse" aria-labelledby="agency-pulse-title">
    <div className="agency-pulse-heading">
      <div><p className="eyebrow">Operations / Live workspace signals</p><h2 id="agency-pulse-title">Workspace pulse</h2><p>A single view of client coverage, publishing activity, and the work that needs an operator.</p></div>
      <span className="agency-pulse-source"><span className="dot" /> Neon records</span>
    </div>
    <div className="agency-pulse-grid">
      {metrics.map((metric) => { const Icon = metric.icon; return <article className="agency-pulse-card" key={metric.label}>
        <div className="agency-pulse-card-top"><span className={`agency-pulse-icon ${metric.tone}`}><Icon size={14} /></span><span className="agency-pulse-label">{metric.label}</span></div>
        <strong className="agency-pulse-value">{metric.value.toLocaleString()}</strong>
        <div className="agency-pulse-state"><span className={`agency-pulse-state-dot ${metric.tone}`} />{metric.state}</div>
        <div className="agency-pulse-meter" aria-hidden="true"><span className={metric.tone} style={{ width: `${Math.min(100, Math.max(metric.value ? 18 : 6, metric.value * 18))}%` }} /></div>
        <small>{metric.note}</small>
      </article>; })}
    </div>
    <div className="agency-pulse-foot"><span><span className="dot" /> Live workspace state · no presentation-only totals</span><span>{clients.length} {clients.length === 1 ? "client" : "clients"}</span></div>
  </section>;
}

function AdminWorkflow({ previewClient }: { previewClient: DemoClient }) {
  const actions = [
    { label: "Manage client portal", detail: "Edit Website GSC and GBP results", href: `/admin/clients/${previewClient.id}`, icon: PencilLine, tone: "orange" },
    { label: "Review client feedback", detail: "Review questions, issues, and requests", href: "/admin/feedback", icon: MessageCircle, tone: "teal" },
    { label: "Add client workspace", detail: "Create an isolated reporting workspace", href: "/admin/clients/new", icon: Plus, tone: "purple" },
  ] as const;

  return <section className="card panel admin-workflow" aria-labelledby="admin-workflow-title">
    <div className="panel-heading"><div><p className="eyebrow">Admin workflow</p><h2 id="admin-workflow-title">Start with the next operator action</h2><p>Keep client setup, portal editing, and communication one click away.</p></div><ShieldCheck size={18} color="#148f83" /></div>
    <div className="admin-workflow-grid">{actions.map(({ label, detail, href, icon: Icon, tone }) => <Link className="admin-workflow-action" href={href} key={label}><span className={`admin-workflow-icon ${tone}`}><Icon size={15} /></span><span><strong>{label}</strong><small>{detail}</small></span><ArrowUpRight size={14} /></Link>)}</div>
  </section>;
}

export function AdminDashboard({ databaseClients, summary, activityItems = [] }: { databaseClients?: DemoClient[]; summary?: AdminSummary; activityItems?: ActivityItem[] }) {
  const clients = databaseClients ?? demoClients;
  const previewClient = clients[0] ?? demoClient;
  const liveSummary = summary ?? { publishedThisMonth: 0 };
  const draftCount = previewClient.draftCount ?? 0;
  const clientPagination = useTablePagination(clients);
  const clientExportColumns: TableExportColumn<DemoClient>[] = [
    { key: "businessName", label: "Client", getValue: (client) => client.businessName },
    { key: "services", label: "Portal coverage", getValue: (client) => client.services.join(", ") },
    { key: "publishedMetrics", label: "Published metrics", getValue: (client) => client.publishedMetrics ?? 0 },
    { key: "lastPublished", label: "Last published", getValue: (client) => client.lastPublished },
    { key: "status", label: "Status", getValue: (client) => client.status },
    { key: "draftCount", label: "Draft count", getValue: (client) => client.draftCount ?? 0 },
  ];

  const healthClients: ClientHealth[] = clients.map((client) => {
    const { health, healthReason } = deriveHealth(client);
    return {
      id: client.id,
      businessName: client.businessName,
      initials: client.initials,
      status: client.status as "Active" | "Paused",
      health,
      healthReason,
      draftCount: client.draftCount ?? 0,
      lastPublished: client.lastPublished,
      services: client.services,
    };
  });

  return (
    <AppShell mode="admin">
      <div className="content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">CRM workspace</p>
            <h1>Workspace overview</h1>
            <p>Monitor client coverage, publishing readiness, and the next action for your agency.</p>
          </div>
          <div className="heading-actions"><Link className="button" href="/admin/clients"><UsersRound size={14} /> View clients</Link><Link className="button primary" href="/admin/clients/new"><Plus size={14} /> Add client</Link></div>
        </div>

        <AdminQuickActions />

        <AgencyPulse clients={clients} summary={liveSummary} />

        <div className="admin-two-col">
          <AdminClientHealth clients={healthClients} />
          <AdminActivityFeed items={activityItems} />
        </div>

        <AdminWorkflow previewClient={previewClient} />

        <section className="card panel" id="clients">
          <div className="panel-heading"><div><h2>Client workspaces</h2><p>Every client has isolated reporting services, portal access, and publishing state.</p></div><div className="panel-heading-actions"><TableExportActions rows={clients} columns={clientExportColumns} fileName="client-workspaces" label="client workspace data" /><Link className="button" href="/admin/clients">View all clients <ArrowUpRight size={12} /></Link><Link className="button" href="/admin/users"><UsersRound size={14} /> Manage users</Link></div></div>
          <div className="table-scroll"><table className="client-table"><thead><tr><th>Client</th><th>Portal coverage</th><th>Content</th><th>Last published</th><th>State</th><th /></tr></thead><tbody>{clientPagination.pageRows.map((client) => <tr key={client.id}><td><div className="client-name"><span className="client-logo">{client.initials}</span><span><strong>{client.businessName}</strong><small>{client.portalUsers ?? 0} portal users</small></span></div></td><td>{client.services.length ? client.services.map((service) => <span className="service-tag" key={service}>{service}</span>) : <span className="table-muted">Not configured</span>}</td><td><strong className="table-number">{client.publishedMetrics ?? 0}</strong><span className="table-muted"> published metrics</span></td><td>{client.lastPublished}</td><td><span className={`status ${client.status === "Paused" ? "progress" : client.draftCount ? "progress" : "complete"}`}>{client.status === "Paused" ? "Paused" : client.draftCount ? `${client.draftCount} to review` : "Ready"}</span></td><td><Link className="table-action" href={`/admin/clients/${client.id}`}>Manage client <ArrowUpRight size={12} style={{ verticalAlign: "-2px" }} /></Link></td></tr>)}</tbody></table></div>
          <TablePagination label="Client workspaces" {...clientPagination} />
        </section>

        <div className="dashboard-grid" id="builder">
          <section className="card panel"><div className="panel-heading"><div><h2>Client presentation editor</h2><p>Prepare the client-visible results for {previewClient.businessName}</p></div><Link className="button" href={`/admin/clients/${previewClient.id}`}>Edit results <ArrowUpRight size={13} /></Link></div><div className="mini-list"><div className="list-row"><div className="list-icon"><Layers3 size={15} /></div><div className="list-body"><div className="list-title">Metric results</div><div className="list-meta">Edit values, reporting periods, notes, and publish state</div></div><span className={`status ${draftCount ? "progress" : "complete"}`}>{draftCount ? `${draftCount} draft${draftCount === 1 ? "" : "s"}` : "Ready"}</span></div><div className="list-row"><div className="list-icon"><CheckCircle2 size={15} /></div><div className="list-body"><div className="list-title">Client report preview</div><div className="list-meta">Review the polished GBP performance presentation before sharing</div></div><span className="status complete">Ready</span></div></div></section>
        </div>
      </div>
    </AppShell>
  );
}
