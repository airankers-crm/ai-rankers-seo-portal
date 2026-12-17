"use client";

import { useState, useCallback } from "react";
import { WEBHOOK_EVENTS } from "../lib/webhooks/events";

interface Endpoint {
  id: string;
  url: string;
  description: string | null;
  events: string[];
  clientId: string | null;
  active: boolean;
  consecutiveFailures: number;
  createdAt: string;
  deliveryCount: number;
}

interface Client {
  id: string;
  businessName: string;
}

interface Delivery {
  id: string;
  event: string;
  status: string;
  attempts: number;
  responseStatus: number | null;
  error: string | null;
  createdAt: string;
}

interface Props {
  initialEndpoints: Endpoint[];
  clients: Client[];
  isPreview: boolean;
}

export function WebhookManagement({ initialEndpoints, clients, isPreview }: Props) {
  const [endpoints, setEndpoints] = useState(initialEndpoints);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [selectedEndpoint, setSelectedEndpoint] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loadingDeliveries, setLoadingDeliveries] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    url: "",
    description: "",
    events: [] as string[],
    clientId: "",
  });

  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin/webhooks");
    if (response.ok) {
      const data = await response.json();
      setEndpoints(data.map((e: Record<string, unknown> & { _count?: { deliveries: number } }) => ({
        ...e,
        deliveryCount: e._count?.deliveries ?? 0,
      })));
    }
  }, []);

  const handleCreate = async () => {
    if (isPreview) return;
    setCreating(true);
    try {
      const response = await fetch("/api/admin/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: form.url,
          description: form.description || undefined,
          events: form.events,
          clientId: form.clientId || null,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setRevealedSecret(data.secret);
        setShowCreate(false);
        setForm({ url: "", description: "", events: [], clientId: "" });
        await refresh();
      } else {
        alert(data.error || "Failed to create webhook.");
      }
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (id: string, active: boolean) => {
    if (isPreview) return;
    await fetch(`/api/admin/webhooks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    await refresh();
  };

  const deleteEndpoint = async (id: string) => {
    if (isPreview) return;
    if (!confirm("Delete this webhook endpoint? This cannot be undone.")) return;
    await fetch(`/api/admin/webhooks/${id}`, { method: "DELETE" });
    await refresh();
    if (selectedEndpoint === id) setSelectedEndpoint(null);
  };

  const testEndpoint = async (id: string) => {
    if (isPreview) return;
    setTestingId(id);
    try {
      const response = await fetch(`/api/admin/webhooks/${id}/test`, { method: "POST" });
      const data = await response.json();
      if (data.ok) {
        alert(`Ping successful (HTTP ${data.status})`);
      } else {
        alert(`Ping failed: ${data.error || `HTTP ${data.status}`}`);
      }
    } catch {
      alert("Ping failed: network error");
    } finally {
      setTestingId(null);
    }
  };

  const loadDeliveries = async (id: string) => {
    if (selectedEndpoint === id) {
      setSelectedEndpoint(null);
      return;
    }
    setSelectedEndpoint(id);
    setLoadingDeliveries(true);
    try {
      const response = await fetch(`/api/admin/webhooks/${id}/deliveries`);
      if (response.ok) setDeliveries(await response.json());
    } finally {
      setLoadingDeliveries(false);
    }
  };

  const toggleEvent = (event: string) => {
    setForm((prev) => ({
      ...prev,
      events: prev.events.includes(event) ? prev.events.filter((e) => e !== event) : [...prev.events, event],
    }));
  };

  return (
    <div className="webhook-management">
      {revealedSecret && (
        <div className="webhook-secret-banner">
          <strong>Signing secret — copy it now, it won&apos;t be shown again:</strong>
          <code>{revealedSecret}</code>
          <button type="button" className="btn btn-sm" onClick={() => { navigator.clipboard.writeText(revealedSecret).catch(() => {}); }}>Copy</button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRevealedSecret(null)}>Dismiss</button>
        </div>
      )}

      <div className="webhook-toolbar">
        <span className="webhook-count">{endpoints.length} endpoint{endpoints.length !== 1 ? "s" : ""}</span>
        {!isPreview && (
          <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
            + Add endpoint
          </button>
        )}
      </div>

      {showCreate && (
        <div className="webhook-create-form card">
          <h3>New webhook endpoint</h3>
          <label>
            URL <span className="required">*</span>
            <input type="url" placeholder="https://example.com/webhook" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          </label>
          <label>
            Description
            <input type="text" placeholder="Optional description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} />
          </label>
          <label>
            Scope to client
            <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              <option value="">All clients (global)</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.businessName}</option>)}
            </select>
          </label>
          <fieldset className="webhook-events-fieldset">
            <legend>Events <span className="required">*</span></legend>
            <div className="webhook-event-actions">
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setForm({ ...form, events: [...WEBHOOK_EVENTS] })}>Select all</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setForm({ ...form, events: [] })}>Clear</button>
            </div>
            <div className="webhook-events-grid">
              {WEBHOOK_EVENTS.map((event) => (
                <label key={event} className="webhook-event-checkbox">
                  <input type="checkbox" checked={form.events.includes(event)} onChange={() => toggleEvent(event)} />
                  <span>{event.replace(/_/g, " ").toLowerCase()}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="webhook-form-actions">
            <button type="button" className="btn btn-primary" disabled={!form.url || form.events.length === 0 || creating} onClick={handleCreate}>
              {creating ? "Creating…" : "Create endpoint"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </div>
      )}

      {endpoints.length === 0 && !showCreate && (
        <div className="empty-state">
          <p>No webhook endpoints configured yet.</p>
          <p className="muted">Webhooks let you notify external services when events happen — like a new client, a goal update, or a report being sent.</p>
        </div>
      )}

      <div className="webhook-list">
        {endpoints.map((ep) => (
          <div key={ep.id} className={`webhook-card card${!ep.active ? " webhook-disabled" : ""}`}>
            <div className="webhook-card-header">
              <div className="webhook-card-info">
                <code className="webhook-url">{ep.url}</code>
                {ep.description && <span className="webhook-desc">{ep.description}</span>}
                <div className="webhook-meta">
                  <span className={`webhook-status-badge ${ep.active ? "active" : "inactive"}`}>
                    {ep.active ? "Active" : "Disabled"}
                  </span>
                  {ep.consecutiveFailures > 0 && (
                    <span className="webhook-failures">{ep.consecutiveFailures} consecutive failure{ep.consecutiveFailures !== 1 ? "s" : ""}</span>
                  )}
                  <span className="muted">{ep.events.length} event{ep.events.length !== 1 ? "s" : ""}</span>
                  <span className="muted">{ep.deliveryCount} deliver{ep.deliveryCount !== 1 ? "ies" : "y"}</span>
                </div>
              </div>
              <div className="webhook-card-actions">
                <button type="button" className="btn btn-sm" onClick={() => testEndpoint(ep.id)} disabled={testingId === ep.id || isPreview}>
                  {testingId === ep.id ? "Testing…" : "Ping"}
                </button>
                <button type="button" className="btn btn-sm" onClick={() => loadDeliveries(ep.id)}>
                  {selectedEndpoint === ep.id ? "Hide log" : "Delivery log"}
                </button>
                {!isPreview && (
                  <>
                    <button type="button" className="btn btn-sm" onClick={() => toggleActive(ep.id, !ep.active)}>
                      {ep.active ? "Disable" : "Enable"}
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteEndpoint(ep.id)}>Delete</button>
                  </>
                )}
              </div>
            </div>

            {selectedEndpoint === ep.id && (
              <div className="webhook-deliveries">
                <h4>Recent deliveries</h4>
                {loadingDeliveries ? (
                  <p className="muted">Loading…</p>
                ) : deliveries.length === 0 ? (
                  <p className="muted">No deliveries yet.</p>
                ) : (
                  <table className="webhook-deliveries-table">
                    <thead>
                      <tr><th>Event</th><th>Status</th><th>HTTP</th><th>Attempts</th><th>Time</th></tr>
                    </thead>
                    <tbody>
                      {deliveries.map((d) => (
                        <tr key={d.id}>
                          <td><code>{d.event}</code></td>
                          <td><span className={`delivery-status ${d.status.toLowerCase()}`}>{d.status}</span></td>
                          <td>{d.responseStatus ?? "—"}</td>
                          <td>{d.attempts}</td>
                          <td className="muted">{new Date(d.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
