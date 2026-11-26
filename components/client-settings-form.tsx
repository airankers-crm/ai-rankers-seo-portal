"use client";

import { CheckCircle2, CircleAlert, Info } from "lucide-react";
import { useState } from "react";
import { getClientPortalReadiness } from "../lib/client-readiness";

type ClientSettings = {
  id: string;
  businessName: string;
  brandMark: string | null;
  brandAccent: string;
  websiteUrl: string | null;
  contactEmail: string | null;
  businessPhone: string | null;
  serviceArea: string | null;
  businessHours: string | null;
  timezone: string;
  hasWebsiteSeo: boolean;
  hasAnalytics: boolean;
  hasGbpSeo: boolean;
};

export function ClientSettingsForm({ client }: { client: ClientSettings }) {
  const [websiteUrl, setWebsiteUrl] = useState(client.websiteUrl ?? "");
  const [contactEmail, setContactEmail] = useState(client.contactEmail ?? "");
  const [businessPhone, setBusinessPhone] = useState(client.businessPhone ?? "");
  const [serviceArea, setServiceArea] = useState(client.serviceArea ?? "");
  const [businessHours, setBusinessHours] = useState(client.businessHours ?? "");
  const [brandMark, setBrandMark] = useState(client.brandMark ?? "");
  const [brandAccent, setBrandAccent] = useState(client.brandAccent);
  const [timezone, setTimezone] = useState(client.timezone);
  const [hasWebsiteSeo, setHasWebsiteSeo] = useState(client.hasWebsiteSeo);
  const [hasAnalytics, setHasAnalytics] = useState(client.hasAnalytics);
  const [hasGbpSeo, setHasGbpSeo] = useState(client.hasGbpSeo);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const readiness = getClientPortalReadiness({ businessName: client.businessName, contactEmail, websiteUrl, serviceArea, businessPhone, businessHours, brandMark, timezone, hasWebsiteSeo, hasAnalytics, hasGbpSeo });
  const websiteReportingEnabled = hasWebsiteSeo || hasAnalytics;
  const contactEmailItem = readiness.requiredItems.find((item) => item.key === "contactEmail");

  async function save() {
    setPending(true);
    setStatus("");
    setError("");
    try {
      const response = await fetch(`/api/admin/clients/${client.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ websiteUrl, contactEmail, businessPhone, serviceArea, businessHours, brandMark, brandAccent, timezone, hasWebsiteSeo, hasAnalytics, hasGbpSeo }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        setError(body?.error || "We could not save these settings.");
        return;
      }

      setStatus("Workspace details saved");
    } catch {
      setError("We could not save these settings. Check the connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="settings-form">
      <div className="settings-section-heading">
        <div><p className="eyebrow">Portal setup profile</p><h3>Business details</h3><p>Save a draft at any time. Publishing and inviting stay locked until the required details are complete.</p></div>
        <span className={`settings-readiness-badge ${readiness.ready ? "ready" : "pending"}`}>{readiness.ready ? "Ready for invite" : "Required details missing"}</span>
      </div>

      <div className="settings-readiness-panel" aria-label="Client portal readiness">
        <div className="settings-readiness-heading"><div><strong>Portal readiness</strong><span>{readiness.ready ? "The workspace can move to review and invite." : `${readiness.missing.length} required ${readiness.missing.length === 1 ? "item" : "items"} still need attention.`}</span></div><Info size={15} /></div>
        <div className="settings-readiness-list">
          {readiness.requiredItems.map((item) => <div className={`settings-readiness-item ${item.complete ? "complete" : "missing"}`} key={item.key}>{item.complete ? <CheckCircle2 size={14} /> : <CircleAlert size={14} />}<span><strong>{item.label}</strong><small>{item.detail}</small></span></div>)}
        </div>
        <div className="settings-recommended"><span>Recommended before launch</span>{readiness.recommendedItems.map((item) => <span className={item.complete ? "complete" : ""} key={item.key}>{item.complete ? "✓" : "○"} {item.label}</span>)}</div>
      </div>

      <div className="settings-section-heading compact"><div><p className="eyebrow">Workspace identity</p><h3>Business and contact information</h3></div><span className="settings-required-note">Required fields are marked</span></div>
      <div className="settings-grid">
        <label className="settings-field-wide">Business name <span className="label-required">Required</span><input value={client.businessName} readOnly aria-readonly="true" className="settings-readonly" /></label>
        <label>Brand mark <span className="label-hint">Optional · 1–3 letters</span><input value={brandMark} onChange={(event) => setBrandMark(event.target.value.slice(0, 3).toUpperCase())} placeholder="TR" maxLength={3} /></label>
        <label>Accent color <span className="label-hint">Optional · used in the client identity</span><span className="color-input"><input type="color" value={brandAccent} onChange={(event) => setBrandAccent(event.target.value)} /><input value={brandAccent} onChange={(event) => setBrandAccent(event.target.value)} pattern="^#[0-9A-Fa-f]{6}$" aria-label="Accent color hex value" /></span></label>
        <label>Primary contact email <span className="label-required">Required</span><input type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} placeholder="client@example.com" required aria-invalid={Boolean(contactEmail) && !contactEmailItem?.complete} /></label>
        <label>Website URL <span className={websiteReportingEnabled ? "label-required" : "label-hint"}>{websiteReportingEnabled ? "Required for selected services" : "Optional for GBP-only"}</span><input type="url" value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} placeholder="https://example.com" required={websiteReportingEnabled} /></label>
        <label>Business phone <span className="label-hint">Recommended</span><input type="tel" value={businessPhone} onChange={(event) => setBusinessPhone(event.target.value)} placeholder="+1 (555) 555-5555" /></label>
        <label>Service area <span className={hasGbpSeo ? "label-required" : "label-hint"}>{hasGbpSeo ? "Required for GBP SEO" : "Optional unless GBP SEO is enabled"}</span><input value={serviceArea} onChange={(event) => setServiceArea(event.target.value)} placeholder="City, State" required={hasGbpSeo} /></label>
        <label>Business hours <span className="label-hint">Recommended</span><input value={businessHours} onChange={(event) => setBusinessHours(event.target.value)} placeholder="Mon–Fri, 8:00 AM–6:00 PM" /></label>
        <label>Reporting timezone <span className="label-required">Required</span><select value={timezone} onChange={(event) => setTimezone(event.target.value)} required><option>America/New_York</option><option>America/Chicago</option><option>America/Denver</option><option>America/Los_Angeles</option><option>Europe/London</option><option>Asia/Singapore</option></select></label>
      </div>

      <div className="settings-section-heading compact"><div><p className="eyebrow">Reporting access</p><h3>Choose the client-facing services</h3><p>At least one service is required. The selection also determines which business details are mandatory.</p></div><span className="settings-required-note">At least one required</span></div>
      <div className="service-options" role="group" aria-label="Client-facing reporting services">
        <label className="service-option"><input type="checkbox" checked={hasWebsiteSeo} onChange={(event) => setHasWebsiteSeo(event.target.checked)} /><span><strong>Website GSC</strong><small>Google Search Console visibility and organic search performance</small></span></label>
        <label className="service-option"><input type="checkbox" checked={hasAnalytics} onChange={(event) => setHasAnalytics(event.target.checked)} /><span><strong>Analytics</strong><small>Google Analytics visitor, engagement, and conversion reporting</small></span></label>
        <label className="service-option"><input type="checkbox" checked={hasGbpSeo} onChange={(event) => setHasGbpSeo(event.target.checked)} /><span><strong>GBP SEO</strong><small>Local visibility, profile health, and calls</small></span></label>
      </div>

      <div className="form-actions"><span className={`save-status${error ? " error-text" : ""}`} role={error ? "alert" : "status"}>{error || status}</span><button className="button primary" onClick={() => void save()} disabled={pending}>{pending ? "Saving…" : "Save workspace details"}</button></div>
    </div>
  );
}
