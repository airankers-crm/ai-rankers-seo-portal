"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Search, UsersRound } from "lucide-react";
import { TableExportActions, TablePagination, useTablePagination } from "./ui/table-tools";
import { AppShell } from "./app-shell";
import type { TableExportColumn } from "../lib/table-export";

export type SalesAttributionRow = {
  id: string;
  businessName: string;
  contactEmail: string;
  salesAgentId: string;
  salesAgentName: string;
  salesAgentEmail: string;
  source: "Sales intake" | "Create client";
  status: string;
  createdAt: string;
  workspaceId: string | null;
};

type SalesAgentOption = { id: string; name: string; email: string };

const exportColumns: TableExportColumn<SalesAttributionRow>[] = [
  { key: "businessName", label: "Client", getValue: (row) => row.businessName },
  { key: "contactEmail", label: "Contact email", getValue: (row) => row.contactEmail },
  { key: "salesAgentName", label: "Sales owner", getValue: (row) => row.salesAgentName },
  { key: "salesAgentEmail", label: "Sales owner email", getValue: (row) => row.salesAgentEmail },
  { key: "source", label: "Source", getValue: (row) => row.source },
  { key: "status", label: "Status", getValue: (row) => statusLabel(row.status) },
  { key: "createdAt", label: "Created at", getValue: (row) => row.createdAt },
  { key: "workspaceId", label: "Workspace ID", getValue: (row) => row.workspaceId },
];

function statusLabel(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

export function SalesAttributionPage({ rows, salesAgents }: { rows: SalesAttributionRow[]; salesAgents: SalesAgentOption[] }) {
  const [query, setQuery] = useState("");
  const [salesAgentId, setSalesAgentId] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesQuery = !normalizedQuery || [row.businessName, row.contactEmail, row.salesAgentName, row.salesAgentEmail].some((value) => value.toLowerCase().includes(normalizedQuery));
      return matchesQuery
        && (salesAgentId === "ALL" || row.salesAgentId === salesAgentId)
        && (source === "ALL" || row.source === source)
        && (status === "ALL" || row.status === status);
    });
  }, [query, rows, salesAgentId, source, status]);
  const pagination = useTablePagination(filteredRows, `${query}|${salesAgentId}|${source}|${status}`);
  const statusOptions = [...new Set(rows.map((row) => row.status))].sort();
  const pendingCount = rows.filter((row) => row.status === "PENDING_REVIEW" || row.status === "NEEDS_INFORMATION").length;

  return (
    <AppShell mode="admin" activeNav="Sales intake">
      <div className="content sales-attribution-page">
      <div className="sales-attribution-heading">
        <div>
          <p className="eyebrow">Sales workspace</p>
          <h1>Sales attribution</h1>
          <p>See who owns each client handoff, whether it came from Sales intake or a direct workspace creation, and whether a workspace is ready.</p>
        </div>
        <span className="sales-attribution-total"><UsersRound size={15} /> {rows.length} client handoffs</span>
      </div>

      <nav className="sales-intake-subnav" aria-label="Sales workspace">
        <Link href="/admin/sales-intake">Client intake</Link>
        <Link href="/admin/sales-intake/attribution" aria-current="page">Sales attribution</Link>
      </nav>

      <section className="card sales-attribution-card" aria-labelledby="sales-attribution-table-title">
        <div className="sales-attribution-card-heading">
          <div><p className="eyebrow">Ownership overview</p><h2 id="sales-attribution-table-title">Client handoffs</h2><p>{pendingCount} intake{pendingCount === 1 ? "" : "s"} awaiting a final review decision.</p></div>
          <TableExportActions rows={filteredRows} columns={exportColumns} fileName="sales-attribution" label="sales attribution data" />
        </div>
        <div className="sales-attribution-toolbar">
          <label className="sales-attribution-search"><Search size={14} /><span className="sr-only">Search client handoffs</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search clients, contact, or sales owner" /></label>
          <label className="sales-attribution-filter"><span className="sr-only">Filter sales owner</span><select value={salesAgentId} onChange={(event) => setSalesAgentId(event.target.value)}><option value="ALL">All sales owners</option>{salesAgents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}</select></label>
          <label className="sales-attribution-filter"><span className="sr-only">Filter source</span><select value={source} onChange={(event) => setSource(event.target.value)}><option value="ALL">All sources</option><option value="Sales intake">Sales intake</option><option value="Create client">Create client</option></select></label>
          <label className="sales-attribution-filter"><span className="sr-only">Filter status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">All statuses</option>{statusOptions.map((option) => <option key={option} value={option}>{statusLabel(option)}</option>)}</select></label>
        </div>
        <div className="sales-attribution-table-wrap">
          <table className="sales-attribution-table">
            <thead><tr><th>Client</th><th>Sales owner</th><th>Source</th><th>Status</th><th>Received</th><th>Workspace</th></tr></thead>
            <tbody>{pagination.pageRows.length ? pagination.pageRows.map((row) => <tr key={row.id}>
              <td><strong>{row.businessName}</strong><small>{row.contactEmail}</small></td>
              <td><strong>{row.salesAgentName}</strong><small>{row.salesAgentEmail}</small></td>
              <td>{row.source}</td>
              <td><span className={`sales-attribution-status ${row.status.toLowerCase()}`}>{statusLabel(row.status)}</span></td>
              <td>{formatDate(row.createdAt)}</td>
              <td>{row.workspaceId ? <Link className="sales-attribution-workspace-link" href={`/admin/clients/${row.workspaceId}`}>Open workspace <ArrowUpRight size={13} /></Link> : <span className="sales-attribution-no-workspace">Not created</span>}</td>
            </tr>) : <tr><td className="sales-attribution-empty" colSpan={6}>{rows.length ? "No handoffs match these filters." : "No client handoffs are available yet."}</td></tr>}</tbody>
          </table>
        </div>
        <div className="sales-attribution-table-foot"><span>Exports include all filtered rows, not just this page.</span><span>{filteredRows.length} matching handoff{filteredRows.length === 1 ? "" : "s"}</span></div>
        {filteredRows.length ? <TablePagination label="Sales attribution" {...pagination} /> : null}
      </section>
      </div>
    </AppShell>
  );
}
