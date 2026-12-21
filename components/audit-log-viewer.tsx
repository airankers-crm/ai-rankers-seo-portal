"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "./app-shell";
import { Calendar, ChevronLeft, ChevronRight, Download, Filter, Loader2, Search, Shield, X } from "lucide-react";

type AuditRow = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorName: string;
  clientName: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
};

type ApiResponse = {
  rows: AuditRow[];
  total: number;
  page: number;
  pageCount: number;
};

const SCOPES = ["Workspace", "Client", "Report", "Integration", "CRM", "Access"] as const;
const PAGE_SIZE = 50;

function formatAction(action: string) {
  return action.replaceAll("_", " ").toLowerCase().replace(/(^|\s)\S/g, (l) => l.toUpperCase());
}

function getScope(entityType: string, action: string) {
  if (entityType === "WorkspaceSettings") return "Workspace";
  if (entityType === "GoogleIntegration") return "Integration";
  if (entityType === "Report" || entityType === "DashboardVersion") return "Report";
  if (entityType === "User" || action.includes("INVITATION")) return "Access";
  if (["Goal", "GoalAnnotation", "Task", "Activity", "Appointment", "Call", "Contact"].includes(entityType)) return "CRM";
  return "Client";
}

function scopeColor(scope: string) {
  const map: Record<string, string> = {
    Workspace: "var(--scope-workspace, #7c3aed)",
    Client: "var(--scope-client, #2563eb)",
    Report: "var(--scope-report, #059669)",
    Integration: "var(--scope-integration, #d97706)",
    CRM: "var(--scope-crm, #0891b2)",
    Access: "var(--scope-access, #dc2626)",
  };
  return map[scope] || "var(--color-text-secondary, #666)";
}

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function DiffViewer({ before, after }: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }) {
  if (!before && !after) return <p className="audit-diff-empty">No data changes recorded.</p>;

  const allKeys = Array.from(new Set([...Object.keys(before || {}), ...Object.keys(after || {})]));
  const changes = allKeys.filter((k) => JSON.stringify((before || {})[k]) !== JSON.stringify((after || {})[k]));

  if (changes.length === 0 && before && after) return <p className="audit-diff-empty">No field-level changes detected.</p>;

  return (
    <div className="audit-diff">
      {changes.map((key) => {
        const old = (before || {})[key];
        const val = (after || {})[key];
        return (
          <div key={key} className="audit-diff-row">
            <span className="audit-diff-key">{key}</span>
            {old !== undefined && <span className="audit-diff-old">{JSON.stringify(old)}</span>}
            {val !== undefined && <span className="audit-diff-new">{JSON.stringify(val)}</span>}
          </div>
        );
      })}
      {!before && after && Object.entries(after).map(([key, val]) => (
        <div key={key} className="audit-diff-row">
          <span className="audit-diff-key">{key}</span>
          <span className="audit-diff-new">{JSON.stringify(val)}</span>
        </div>
      ))}
    </div>
  );
}

export function AuditLogViewer({ isPreview }: { isPreview: boolean }) {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState("");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selected, setSelected] = useState<AuditRow | null>(null);

  const fetchLogs = useCallback(async () => {
    if (isPreview) { setLoading(false); return; }
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));
    if (scope) params.set("scope", scope);
    if (dateFrom) params.set("from", dateFrom);
    if (dateTo) params.set("to", dateTo);
    try {
      const res = await fetch(`/api/admin/audit?${params}`);
      if (res.ok) setData(await res.json());
    } catch { /* handled by empty state */ }
    setLoading(false);
  }, [isPreview, page, scope, dateFrom, dateTo]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const filtered = useMemo(() => {
    if (!data?.rows) return [];
    if (!search.trim()) return data.rows;
    const q = search.toLowerCase();
    return data.rows.filter((r) =>
      r.action.toLowerCase().includes(q) ||
      r.actorName.toLowerCase().includes(q) ||
      r.entityType.toLowerCase().includes(q) ||
      (r.clientName && r.clientName.toLowerCase().includes(q))
    );
  }, [data, search]);

  function exportCsv() {
    if (!filtered.length) return;
    const header = "Time,Action,Actor,Scope,Entity,Client\n";
    const body = filtered.map((r) =>
      `"${r.createdAt}","${formatAction(r.action)}","${r.actorName}","${getScope(r.entityType, r.action)}","${r.entityType}${r.entityId ? ` #${r.entityId}` : ""}","${r.clientName || ""}"`
    ).join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell mode="admin" activeNav="Audit activity">
      <div className="audit-viewer">
        <div className="audit-header">
          <div>
            <h1><Shield size={20} /> Audit Activity</h1>
            <p>Review access changes, report publishing, client settings, and CRM transitions.</p>
          </div>
          <button className="button secondary small" onClick={exportCsv} disabled={!filtered.length}>
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div className="audit-filters">
          <div className="audit-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search events, actors, entities…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && <button className="audit-search-clear" onClick={() => setSearch("")}><X size={12} /></button>}
          </div>

          <div className="audit-filter-group">
            <div className="audit-select-wrap">
              <Filter size={12} />
              <select value={scope} onChange={(e) => { setScope(e.target.value); setPage(1); }}>
                <option value="">All scopes</option>
                {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="audit-select-wrap">
              <Calendar size={12} />
              <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} placeholder="From" />
            </div>
            <div className="audit-select-wrap">
              <Calendar size={12} />
              <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} placeholder="To" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="audit-loading"><Loader2 size={20} className="spin" /> Loading audit logs…</div>
        ) : !filtered.length ? (
          <div className="audit-empty">
            <Shield size={32} />
            <h3>{isPreview ? "Preview mode" : "No audit events"}</h3>
            <p>{isPreview ? "Connect admin authentication to view live audit records." : "Events will appear as users change access, publish reports, or modify settings."}</p>
          </div>
        ) : (
          <>
            <div className="audit-table-wrap">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Actor</th>
                    <th>Scope</th>
                    <th>Entity</th>
                    <th>Client</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => {
                    const rowScope = getScope(row.entityType, row.action);
                    return (
                      <tr key={row.id} onClick={() => setSelected(row)} className={selected?.id === row.id ? "active" : ""}>
                        <td className="audit-event">{formatAction(row.action)}</td>
                        <td>{row.actorName}</td>
                        <td><span className="audit-scope-badge" style={{ color: scopeColor(rowScope), background: `${scopeColor(rowScope)}18` }}>{rowScope}</span></td>
                        <td className="audit-entity">{row.entityType}{row.entityId ? <small> #{row.entityId.slice(0, 8)}</small> : ""}</td>
                        <td>{row.clientName || "—"}</td>
                        <td className="audit-time" title={new Date(row.createdAt).toLocaleString()}>{relativeTime(row.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {data && data.pageCount > 1 && (
              <div className="audit-pagination">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={14} /> Previous</button>
                <span>Page {page} of {data.pageCount} · {data.total} events</span>
                <button disabled={page >= data.pageCount} onClick={() => setPage(page + 1)}>Next <ChevronRight size={14} /></button>
              </div>
            )}
          </>
        )}

        {selected && (
          <div className="audit-drawer-backdrop" onClick={() => setSelected(null)}>
            <div className="audit-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="audit-drawer-header">
                <h2>Event Detail</h2>
                <button onClick={() => setSelected(null)}><X size={16} /></button>
              </div>
              <div className="audit-drawer-body">
                <dl className="audit-drawer-meta">
                  <dt>Action</dt><dd>{formatAction(selected.action)}</dd>
                  <dt>Actor</dt><dd>{selected.actorName}</dd>
                  <dt>Scope</dt><dd><span className="audit-scope-badge" style={{ color: scopeColor(getScope(selected.entityType, selected.action)), background: `${scopeColor(getScope(selected.entityType, selected.action))}18` }}>{getScope(selected.entityType, selected.action)}</span></dd>
                  <dt>Entity</dt><dd>{selected.entityType}{selected.entityId ? ` #${selected.entityId}` : ""}</dd>
                  {selected.clientName && <><dt>Client</dt><dd>{selected.clientName}</dd></>}
                  <dt>Time</dt><dd>{new Date(selected.createdAt).toLocaleString("en-US", { dateStyle: "full", timeStyle: "medium" })}</dd>
                </dl>
                <h3>Changes</h3>
                <DiffViewer before={selected.before} after={selected.after} />
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{auditStyles}</style>
    </AppShell>
  );
}

const auditStyles = `
  .audit-viewer { max-width: 1200px; margin: 0 auto; padding: 1.5rem; }
  .audit-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
  .audit-header h1 { display: flex; align-items: center; gap: 8px; font-size: 1.375rem; font-weight: 700; margin: 0; }
  .audit-header p { font-size: 0.8125rem; color: var(--color-text-secondary, #666); margin: 0.25rem 0 0; }

  .audit-filters { display: flex; gap: 10px; margin-bottom: 1rem; flex-wrap: wrap; align-items: center; }
  .audit-search { flex: 1; min-width: 200px; display: flex; align-items: center; gap: 6px; padding: 7px 10px; border: 1.5px solid var(--color-border, #e0e0e0); border-radius: 8px; background: var(--color-surface, #fff); }
  .audit-search input { flex: 1; border: none; background: none; outline: none; font-size: 0.8125rem; color: var(--color-text, #111); }
  .audit-search-clear { background: none; border: none; cursor: pointer; color: var(--color-text-secondary, #666); padding: 2px; }
  .audit-filter-group { display: flex; gap: 8px; flex-wrap: wrap; }
  .audit-select-wrap { display: flex; align-items: center; gap: 4px; padding: 6px 10px; border: 1.5px solid var(--color-border, #e0e0e0); border-radius: 8px; background: var(--color-surface, #fff); font-size: 0.8125rem; }
  .audit-select-wrap select, .audit-select-wrap input { border: none; background: none; outline: none; font-size: 0.8125rem; color: var(--color-text, #111); }

  .audit-loading { display: flex; align-items: center; gap: 8px; justify-content: center; padding: 3rem; color: var(--color-text-secondary, #666); font-size: 0.875rem; }
  .spin { animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  .audit-empty { text-align: center; padding: 3rem 1rem; color: var(--color-text-secondary, #666); }
  .audit-empty h3 { margin: 0.75rem 0 0.25rem; font-size: 1rem; color: var(--color-text, #111); }
  .audit-empty p { font-size: 0.8125rem; }

  .audit-table-wrap { overflow-x: auto; border: 1px solid var(--color-border, #e0e0e0); border-radius: 10px; background: var(--color-surface, #fff); }
  .audit-table { width: 100%; border-collapse: collapse; font-size: 0.8125rem; }
  .audit-table th { text-align: left; padding: 10px 12px; font-weight: 600; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--color-text-secondary, #666); border-bottom: 1px solid var(--color-border, #e0e0e0); background: var(--color-bg, #f8f9fa); }
  .audit-table td { padding: 10px 12px; border-bottom: 1px solid var(--color-border-light, #f0f0f0); }
  .audit-table tbody tr { cursor: pointer; transition: background 0.1s; }
  .audit-table tbody tr:hover, .audit-table tbody tr.active { background: var(--color-hover, #f5f7fa); }
  .audit-event { font-weight: 500; }
  .audit-entity small { color: var(--color-text-secondary, #666); margin-left: 4px; }
  .audit-time { white-space: nowrap; color: var(--color-text-secondary, #666); }
  .audit-scope-badge { display: inline-block; font-size: 0.6875rem; font-weight: 600; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }

  .audit-pagination { display: flex; align-items: center; justify-content: center; gap: 1rem; padding: 1rem 0; font-size: 0.8125rem; color: var(--color-text-secondary, #666); }
  .audit-pagination button { display: flex; align-items: center; gap: 4px; padding: 6px 12px; border: 1px solid var(--color-border, #e0e0e0); border-radius: 6px; background: var(--color-surface, #fff); cursor: pointer; font-size: 0.8125rem; color: var(--color-text, #111); }
  .audit-pagination button:disabled { opacity: 0.4; cursor: not-allowed; }

  .audit-drawer-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.3); z-index: 100; display: flex; justify-content: flex-end; }
  .audit-drawer { width: 480px; max-width: 90vw; background: var(--color-surface, #fff); height: 100%; overflow-y: auto; box-shadow: -4px 0 24px rgba(0,0,0,0.1); }
  .audit-drawer-header { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--color-border, #e0e0e0); }
  .audit-drawer-header h2 { font-size: 1rem; font-weight: 600; margin: 0; }
  .audit-drawer-header button { background: none; border: none; cursor: pointer; color: var(--color-text-secondary, #666); padding: 4px; }
  .audit-drawer-body { padding: 1.25rem; }
  .audit-drawer-body h3 { font-size: 0.8125rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--color-text-secondary, #666); margin: 1.25rem 0 0.5rem; }
  .audit-drawer-meta { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; font-size: 0.8125rem; margin: 0; }
  .audit-drawer-meta dt { font-weight: 600; color: var(--color-text-secondary, #666); }
  .audit-drawer-meta dd { margin: 0; }

  .audit-diff { display: flex; flex-direction: column; gap: 8px; }
  .audit-diff-empty { font-size: 0.8125rem; color: var(--color-text-secondary, #666); font-style: italic; }
  .audit-diff-row { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border-radius: 6px; background: var(--color-bg, #f8f9fa); }
  .audit-diff-key { font-size: 0.75rem; font-weight: 600; color: var(--color-text-secondary, #666); }
  .audit-diff-old { font-size: 0.8125rem; font-family: monospace; color: var(--color-error, #dc2626); word-break: break-all; }
  .audit-diff-old::before { content: "− "; }
  .audit-diff-new { font-size: 0.8125rem; font-family: monospace; color: var(--color-success, #16a34a); word-break: break-all; }
  .audit-diff-new::before { content: "+ "; }
`;
