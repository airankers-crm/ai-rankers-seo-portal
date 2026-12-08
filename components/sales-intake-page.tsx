"use client";

import { CheckCircle2, ClipboardList, Copy, ExternalLink, FileText, Globe2, Loader2, Mail, MapPin, Phone, Send, ShieldCheck, UserRound } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "./app-shell";
import { BusinessHoursEditor } from "./business-hours-editor";
import { ServiceAreaEditor } from "./service-area-editor";
import { COUNTRY_OPTIONS, createDefaultBusinessHoursSchedule, formatBusinessHours, formatServiceArea, getPostalCodePlaceholder, getRegionLabel, getRegionOptions, getRegionPlaceholder, GOOGLE_ACCESS_OPTIONS, REPORTING_PACKAGE_OPTIONS, SALES_TEAM_OPTIONS, validateSalesIntake, type BusinessHoursMode, type BusinessHoursSchedule, type SalesIntakeErrors, type SalesIntakeFormValues } from "../lib/sales-intake";

type Submission = {
  id: string;
  businessName: string;
  websiteUrl: string | null;
  contactFirstName: string;
  contactLastName: string;
  contactEmail: string;
  contactJobTitle: string | null;
  businessPhone: string;
  businessHours: string;
  addressLine1: string | null;
  addressLine2: string | null;
  addressCity: string | null;
  addressState: string | null;
  addressPostalCode: string | null;
  addressCountry: string;
  serviceArea: string | null;
  serviceAreaState: string | null;
  serviceAreaCities: string | null;
  timezone: string;
  reportingPackage: string;
  googleAccess: string;
  salesTeam: string;
  salesAgentName: string | null;
  clientNotes: string | null;
  internalNotes: string | null;
  status: "PENDING_REVIEW" | "NEEDS_INFORMATION" | "APPROVED" | "REJECTED";
  reviewNote: string | null;
  reviewedAt: string | null;
  createdClientId: string | null;
  createdAt: string;
  salesOwner: { name: string; email: string } | null;
  reviewer: { name: string; email: string } | null;
};

type SalesAgent = { id: string; name: string; email: string };

type SubmittedIntake = {
  id: string;
  businessName: string;
  contactEmail: string;
  createdAt: string;
};

const initialForm = (timezone: string, salesAgentId: string): SalesIntakeFormValues => ({
  businessName: "",
  websiteUrl: "",
  contactFirstName: "",
  contactLastName: "",
  contactEmail: "",
  contactJobTitle: "",
  secondaryEmail: "",
  secondaryPhone: "",
  profileLinks: [""],
  reportTimeline: "MONTHLY",
  customServices: "",
  dashboardEmail: "",
  businessPhone: "",
  businessHours: "Mon 08:00–18:00; Tue 08:00–18:00; Wed 08:00–18:00; Thu 08:00–18:00; Fri 08:00–18:00",
  businessHoursMode: "SCHEDULE",
  businessHoursSchedule: createDefaultBusinessHoursSchedule(),
  addressLine1: "",
  addressLine2: "",
  addressCity: "",
  addressState: "",
  addressPostalCode: "",
  addressCountry: "US",
  serviceArea: "",
  serviceAreaState: "",
  serviceAreaCities: [],
  timezone,
  reportingPackage: "ALL",
  googleAccess: "NOT_NOW",
  salesAgentId,
  salesAgentName: "",
  salesTeam: "SALES",
  clientNotes: "",
  internalNotes: "",
  consent: false,
});

function optionLabel(options: readonly { value: string; label: string }[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

function statusLabel(status: Submission["status"]) {
  return status === "PENDING_REVIEW" ? "Pending review" : status === "NEEDS_INFORMATION" ? "Needs information" : status === "APPROVED" ? "Approved" : "Rejected";
}

function statusTone(status: Submission["status"]) {
  return status === "APPROVED" ? "complete" : status === "REJECTED" ? "muted" : status === "NEEDS_INFORMATION" ? "urgent" : "progress";
}

function formatSubmittedAt(value: string) {
  return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function SalesIntakePage({ initialSubmissions, defaultTimezone, salesAgents, defaultSalesAgentId }: { initialSubmissions: Submission[]; defaultTimezone: string; salesAgents: SalesAgent[]; defaultSalesAgentId: string }) {
  const [values, setValues] = useState(() => initialForm(defaultTimezone, defaultSalesAgentId));
  const [errors, setErrors] = useState<SalesIntakeErrors>({});
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [selectedId, setSelectedId] = useState<string | null>(initialSubmissions.find((submission) => submission.status === "PENDING_REVIEW")?.id ?? initialSubmissions[0]?.id ?? null);
  const [reviewNote, setReviewNote] = useState("");
  const [notice, setNotice] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [submittedIntake, setSubmittedIntake] = useState<SubmittedIntake | null>(null);
  const [pending, setPending] = useState<"submit" | "review" | null>(null);

  const selectedSubmission = useMemo(() => submissions.find((submission) => submission.id === selectedId) ?? null, [selectedId, submissions]);
  const packageDefinition = REPORTING_PACKAGE_OPTIONS.find((option) => option.value === values.reportingPackage) ?? REPORTING_PACKAGE_OPTIONS[0];
  const regionOptions = getRegionOptions(values.addressCountry);
  const regionLabel = getRegionLabel(values.addressCountry);
  const regionPlaceholder = getRegionPlaceholder(values.addressCountry);
  const postalCodePlaceholder = getPostalCodePlaceholder(values.addressCountry);

  function updateCountry(country: string) {
    setValues((current) => ({ ...current, addressCountry: country, addressState: "", serviceArea: "", serviceAreaState: "", serviceAreaCities: [] }));
    setErrors((current) => ({ ...current, addressCountry: undefined, addressState: undefined, addressPostalCode: undefined, serviceArea: undefined, serviceAreaState: undefined, serviceAreaCities: undefined, form: undefined }));
  }

  function update<K extends keyof SalesIntakeFormValues>(field: K, value: SalesIntakeFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  }

  function updateBusinessHours(mode: BusinessHoursMode, schedule: BusinessHoursSchedule) {
    setValues((current) => ({ ...current, businessHoursMode: mode, businessHoursSchedule: schedule, businessHours: formatBusinessHours(mode, schedule) }));
    setErrors((current) => ({ ...current, businessHours: undefined, form: undefined }));
  }

  function updateServiceArea(state: string, cities: string[]) {
    setValues((current) => ({ ...current, serviceAreaState: state, serviceAreaCities: cities, serviceArea: formatServiceArea(state, cities, current.addressCountry) }));
    setErrors((current) => ({ ...current, serviceArea: undefined, serviceAreaState: undefined, serviceAreaCities: undefined, form: undefined }));
  }

  async function refreshSubmissions() {
    const response = await fetch("/api/admin/sales-intake", { cache: "no-store" });
    const body = await response.json().catch(() => null) as { submissions?: Submission[] } | null;
    if (response.ok && body?.submissions) setSubmissions(body.submissions);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submissionValues = { ...values, businessHours: formatBusinessHours(values.businessHoursMode, values.businessHoursSchedule) };
    const validationErrors = validateSalesIntake(submissionValues);
    setErrors(validationErrors);
    setNotice("");
    setInviteUrl("");
    if (Object.keys(validationErrors).length || pending) return;

    setPending("submit");
    try {
      const response = await fetch("/api/admin/sales-intake", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(submissionValues) });
      const body = await response.json().catch(() => null) as { error?: string; fields?: SalesIntakeErrors; submission?: { id: string; createdAt?: string } } | null;
      if (!response.ok || !body?.submission) {
        setErrors({ ...(body?.fields ?? {}), form: body?.error ?? "We could not submit this intake." });
        return;
      }
      setSubmittedIntake({ id: body.submission.id, businessName: submissionValues.businessName, contactEmail: submissionValues.contactEmail, createdAt: body.submission.createdAt ?? new Date().toISOString() });
      setNotice("");
      setValues(initialForm(defaultTimezone, defaultSalesAgentId));
      await refreshSubmissions();
      setSelectedId(body.submission.id);
    } catch {
      setErrors({ form: "We could not reach the intake service. Check your connection and try again." });
    } finally {
      setPending(null);
    }
  }

  async function review(action: "APPROVE" | "NEEDS_INFORMATION" | "REJECT") {
    if (!selectedSubmission || pending) return;
    setPending("review");
    setNotice("");
    setInviteUrl("");
    try {
      const response = await fetch(`/api/admin/sales-intake/${selectedSubmission.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, reviewNote }) });
      const body = await response.json().catch(() => null) as { error?: string; submission?: { status: Submission["status"] }; invitation?: { inviteUrl: string } } | null;
      if (!response.ok || !body?.submission) {
        setNotice(body?.error ?? "The review decision could not be saved.");
        return;
      }
      setNotice(action === "APPROVE" ? "Approved. The workspace and secure invitation are ready." : action === "REJECT" ? "Submission rejected." : "More information requested.");
      if (body.invitation?.inviteUrl) setInviteUrl(body.invitation.inviteUrl);
      setReviewNote("");
      await refreshSubmissions();
    } catch {
      setNotice("The review decision could not be saved. Check the connection and try again.");
    } finally {
      setPending(null);
    }
  }

  async function copyInvite() {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setNotice("Invitation link copied to clipboard.");
  }

  function startAnotherIntake() {
    setSubmittedIntake(null);
    setNotice("");
    setErrors({});
    setInviteUrl("");
  }

  return <AppShell mode="admin" activeNav="Sales intake">
    <div className="content sales-intake-page">
      <div className="sales-intake-hero"><div className="sales-intake-hero-copy"><span className="sales-intake-hero-mark"><ClipboardList size={20} /></span><div><p className="eyebrow">Sales workspace</p><h1>Start a client intake</h1><p>Capture the business context once, route it for review, and create a secure client invitation only after approval.</p><div className="sales-intake-hero-chips"><span><ShieldCheck size={12} /> Internal workflow</span><span><CheckCircle2 size={12} /> Admin-reviewed</span><span><Send size={12} /> Invitation after approval</span></div></div></div><div className="sales-intake-hero-stage"><span>Submission status</span><strong>Pending review</strong><small>New forms stay private until an admin approves them.</small></div></div>
      <nav className="sales-intake-subnav" aria-label="Sales workspace"><Link href="/admin/sales-intake" aria-current="page">Client intake</Link><Link href="/admin/sales-intake/attribution">Sales attribution</Link></nav>

      <div className="sales-intake-layout">
        {submittedIntake ? <section className="card sales-intake-submitted-card" aria-labelledby="sales-intake-submitted-title">
          <div className="sales-intake-submitted-heading"><span className="sales-intake-submitted-mark"><CheckCircle2 size={24} /></span><div><p className="eyebrow">Intake sent</p><h2 id="sales-intake-submitted-title">Client intake is pending review</h2><p>The sales handoff was saved successfully. No client portal access has been created yet.</p></div><span className="status progress">Pending review</span></div>
          <div className="sales-intake-submitted-summary"><div><span>Client workspace</span><strong>{submittedIntake.businessName}</strong></div><div><span>Primary contact</span><strong>{submittedIntake.contactEmail}</strong></div><div><span>Submitted</span><strong>{formatSubmittedAt(submittedIntake.createdAt)}</strong></div></div>
          <div className="sales-intake-submitted-next"><div className="sales-intake-submitted-next-icon"><ClipboardList size={17} /></div><div><p className="eyebrow">What happens next</p><h3>Simple approval handoff</h3><ol><li><span>1</span><div><strong>Admin reviews the intake</strong><small>Business details, services, and internal notes are checked.</small></div></li><li><span>2</span><div><strong>Workspace is created after approval</strong><small>The client remains inactive until the review is approved.</small></div></li><li><span>3</span><div><strong>Secure invitation is sent</strong><small>The client receives access only after the workspace is ready.</small></div></li></ol></div></div>
          <div className="sales-intake-submitted-safe-note"><ShieldCheck size={15} /><span>This submission is now visible in the admin review queue. You can safely close this page.</span></div>
          <div className="sales-intake-submitted-actions"><a className="button" href="#sales-intake-review-queue">View review queue</a><button className="button primary" type="button" onClick={startAnotherIntake}><Send size={14} /> Send another intake</button></div>
        </section> : <section className="card sales-intake-form-card" aria-labelledby="sales-intake-form-title">
          <div className="sales-intake-section-heading"><div><p className="eyebrow">Client information</p><h2 id="sales-intake-form-title">Business and primary contact</h2><p>Required fields are marked. Save nothing until the form is submitted for review.</p></div><span className="sales-intake-required-note">Required fields</span></div>
          <form className="sales-intake-form" onSubmit={submit} noValidate>
            <div className="sales-intake-field-grid"><label className="sales-intake-field-wide">Business name <span>Required</span><div className={`sales-intake-input ${errors.businessName ? "has-error" : ""}`}><Globe2 size={16} /><input value={values.businessName} onChange={(event) => update("businessName", event.target.value)} placeholder="Tony Roofing" maxLength={120} autoComplete="organization" /></div>{errors.businessName ? <small className="sales-intake-error">{errors.businessName}</small> : <small>Use the client-facing business name.</small>}</label><label>Primary contact first name <span>Required</span><div className={`sales-intake-input ${errors.contactFirstName ? "has-error" : ""}`}><UserRound size={16} /><input value={values.contactFirstName} onChange={(event) => update("contactFirstName", event.target.value)} placeholder="Tony" autoComplete="given-name" /></div>{errors.contactFirstName ? <small className="sales-intake-error">{errors.contactFirstName}</small> : null}</label><label>Primary contact last name <span>Required</span><div className={`sales-intake-input ${errors.contactLastName ? "has-error" : ""}`}><UserRound size={16} /><input value={values.contactLastName} onChange={(event) => update("contactLastName", event.target.value)} placeholder="Reed" autoComplete="family-name" /></div>{errors.contactLastName ? <small className="sales-intake-error">{errors.contactLastName}</small> : null}</label><label>Client email <span>Required</span><div className={`sales-intake-input ${errors.contactEmail ? "has-error" : ""}`}><Mail size={16} /><input type="email" value={values.contactEmail} onChange={(event) => update("contactEmail", event.target.value)} placeholder="tony@client.com" autoComplete="email" /></div>{errors.contactEmail ? <small className="sales-intake-error">{errors.contactEmail}</small> : null}</label><label>Job title <span>Optional</span><div className="sales-intake-input"><UserRound size={16} /><input value={values.contactJobTitle} onChange={(event) => update("contactJobTitle", event.target.value)} placeholder="Owner" /></div></label><label>Sales agent <span>Required</span><select value={values.salesAgentId} onChange={(event) => update("salesAgentId", event.target.value)}><option value="">Assign to submitting admin</option>{salesAgents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name} · {agent.email}</option>)}</select><small>Owns the request and client handoff.</small></label><label>Team <span>Required</span><select className={errors.salesTeam ? "has-error" : ""} value={values.salesTeam} onChange={(event) => update("salesTeam", event.target.value)}>{SALES_TEAM_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{errors.salesTeam ? <small className="sales-intake-error">{errors.salesTeam}</small> : null}</label></div>

            <div className="sales-intake-divider" />
            <div className="sales-intake-section-heading compact"><div><p className="eyebrow">Business profile</p><h2>Operating details</h2><p>Set the weekly schedule once so the client profile and local-search context stay accurate.</p></div></div>
            <div className="sales-intake-field-grid"><label>Business phone <span>Required</span><div className={`sales-intake-input ${errors.businessPhone ? "has-error" : ""}`}><Phone size={16} /><input type="tel" value={values.businessPhone} onChange={(event) => update("businessPhone", event.target.value)} placeholder="+1 (555) 555-5555" autoComplete="tel" /></div>{errors.businessPhone ? <small className="sales-intake-error">{errors.businessPhone}</small> : null}</label><div className="sales-intake-field-wide"><label>Business hours <span>Required</span></label><BusinessHoursEditor mode={values.businessHoursMode} schedule={values.businessHoursSchedule} error={errors.businessHours} onModeChange={(mode) => updateBusinessHours(mode, values.businessHoursSchedule)} onScheduleChange={(schedule) => updateBusinessHours(values.businessHoursMode, schedule)} /></div><label>Website URL <span>{packageDefinition.website ? "Required for package" : "Optional"}</span><div className={`sales-intake-input ${errors.websiteUrl ? "has-error" : ""}`}><Globe2 size={16} /><input type="url" value={values.websiteUrl} onChange={(event) => update("websiteUrl", event.target.value)} placeholder="https://example.com" autoComplete="url" /></div>{errors.websiteUrl ? <small className="sales-intake-error">{errors.websiteUrl}</small> : null}</label><label className="sales-intake-field-wide">Address line 1 <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span><div className={`sales-intake-input ${errors.addressLine1 ? "has-error" : ""}`}><MapPin size={16} /><input value={values.addressLine1} onChange={(event) => update("addressLine1", event.target.value)} placeholder="123 Main Street" autoComplete="street-address" /></div>{errors.addressLine1 ? <small className="sales-intake-error">{errors.addressLine1}</small> : <small>Use the official physical business address in the selected country.</small>}</label><label>Address line 2 <span>Optional</span><div className="sales-intake-input"><MapPin size={16} /><input value={values.addressLine2} onChange={(event) => update("addressLine2", event.target.value)} placeholder="Suite 200" autoComplete="address-line2" /></div></label><label>Country <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span><select className={errors.addressCountry ? "has-error" : ""} value={values.addressCountry} onChange={(event) => updateCountry(event.target.value)}><option value="">Choose a country</option>{COUNTRY_OPTIONS.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>{errors.addressCountry ? <small className="sales-intake-error">{errors.addressCountry}</small> : null}</label><label>City <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span><div className={`sales-intake-input ${errors.addressCity ? "has-error" : ""}`}><MapPin size={16} /><input value={values.addressCity} onChange={(event) => update("addressCity", event.target.value)} placeholder="Seattle" autoComplete="address-level2" /></div>{errors.addressCity ? <small className="sales-intake-error">{errors.addressCity}</small> : null}</label><label>{regionLabel} <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span>{regionOptions.length ? <select className={errors.addressState ? "has-error" : ""} value={values.addressState} onChange={(event) => update("addressState", event.target.value)}><option value="">{regionPlaceholder}</option>{regionOptions.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select> : <div className={`sales-intake-input ${errors.addressState ? "has-error" : ""}`}><input value={values.addressState} onChange={(event) => update("addressState", event.target.value)} placeholder={regionPlaceholder} autoComplete="address-level1" /></div>}{errors.addressState ? <small className="sales-intake-error">{errors.addressState}</small> : null}</label><label>ZIP / postal code <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span><div className={`sales-intake-input ${errors.addressPostalCode ? "has-error" : ""}`}><input inputMode={values.addressCountry === "US" ? "numeric" : "text"} value={values.addressPostalCode} onChange={(event) => update("addressPostalCode", event.target.value)} placeholder={postalCodePlaceholder} autoComplete="postal-code" /></div>{errors.addressPostalCode ? <small className="sales-intake-error">{errors.addressPostalCode}</small> : null}</label><div className="sales-intake-field-wide"><label>Service area <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span></label><ServiceAreaEditor country={values.addressCountry} state={values.serviceAreaState} cities={values.serviceAreaCities} stateError={errors.serviceAreaState} citiesError={errors.serviceAreaCities} onStateChange={(state) => updateServiceArea(state, values.serviceAreaCities)} onCitiesChange={(cities) => updateServiceArea(values.serviceAreaState, cities)} /></div><label>Reporting timezone <span>Required</span><select className={errors.timezone ? "has-error" : ""} value={values.timezone} onChange={(event) => update("timezone", event.target.value)}><option>America/Los_Angeles</option><option>America/New_York</option><option>America/Chicago</option><option>America/Denver</option><option>Europe/London</option><option>Asia/Singapore</option></select>{errors.timezone ? <small className="sales-intake-error">{errors.timezone}</small> : null}</label></div>

            <div className="sales-intake-divider" />
            <div className="sales-intake-section-heading compact"><div><p className="eyebrow">Services and access</p><h2>Choose the initial reporting scope</h2><p>Google access is recorded as a future setup request. This form never collects Google passwords or API keys.</p></div></div>
            <div className="sales-intake-field-grid"><label>Reporting package <span>Required</span><select className={errors.reportingPackage ? "has-error" : ""} value={values.reportingPackage} onChange={(event) => update("reportingPackage", event.target.value)}>{REPORTING_PACKAGE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{errors.reportingPackage ? <small className="sales-intake-error">{errors.reportingPackage}</small> : null}</label><label>Google access needed <span>Optional</span><select className={errors.googleAccess ? "has-error" : ""} value={values.googleAccess} onChange={(event) => update("googleAccess", event.target.value)}>{GOOGLE_ACCESS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{errors.googleAccess ? <small className="sales-intake-error">{errors.googleAccess}</small> : <small>Connect later through Google authorization.</small>}</label></div>

            <div className="sales-intake-divider" />
            <div className="sales-intake-section-heading compact"><div><p className="eyebrow">Client context</p><h2>Notes from the client</h2><p>These notes are shared by the client and help the team understand goals, timing, or important context.</p></div><span className="sales-intake-required-note">Client shared</span></div>
            <label className="sales-intake-notes">Client notes <span>Optional</span><textarea value={values.clientNotes} onChange={(event) => update("clientNotes", event.target.value)} maxLength={4000} rows={4} placeholder="Goals, priorities, timing, services, or anything else the team should know." /></label>
            <div className="sales-intake-section-heading compact"><div><p className="eyebrow">Internal handoff</p><h2>Notes for the agency team</h2><p>These notes stay internal and are never shown in the client portal.</p></div><span className="sales-intake-internal-badge"><ShieldCheck size={12} /> Internal only</span></div>
            <label className="sales-intake-notes">Internal notes <span>Optional</span><textarea value={values.internalNotes} onChange={(event) => update("internalNotes", event.target.value)} maxLength={4000} rows={4} placeholder="Capture expectations, timing, access context, or follow-up items. Do not include passwords or API keys." /></label>
            <label className="sales-intake-consent"><input type="checkbox" checked={values.consent} onChange={(event) => update("consent", event.target.checked)} /><span>I confirm that the client provided these details and authorized The AI Rankers team to contact them.</span></label>{errors.consent ? <small className="sales-intake-error">{errors.consent}</small> : null}
            {errors.form ? <p className="sales-intake-form-error" role="alert">{errors.form}</p> : null}{notice ? <p className="sales-intake-success" role="status"><CheckCircle2 size={14} /> {notice}</p> : null}
            <div className="sales-intake-actions"><span><ShieldCheck size={14} /> New submissions remain pending until reviewed.</span><button className="button primary" type="submit" disabled={pending !== null}>{pending === "submit" ? <><Loader2 size={14} className="spin" /> Sending…</> : <><Send size={14} /> Send for review</>}</button></div>
          </form>
        </section>}

        <aside className="sales-intake-side"><section className="card sales-intake-guidance"><div className="sales-intake-side-heading"><span className="sales-intake-side-icon purple"><ClipboardList size={17} /></span><div><p className="eyebrow">What happens next</p><h2>Simple approval flow</h2></div></div><ol><li><span>1</span><div><strong>Sales submits</strong><small>The request enters the pending review queue.</small></div></li><li><span>2</span><div><strong>Admin reviews</strong><small>Confirm the business details and service package.</small></div></li><li><span>3</span><div><strong>Approve and invite</strong><small>The workspace and secure client invitation are created.</small></div></li></ol><div className="sales-intake-safe-note"><ShieldCheck size={15} /><span>Client access is never created from an unreviewed form.</span></div></section><section className="card sales-intake-review-card" id="sales-intake-review-queue"><div className="sales-intake-side-heading"><span className="sales-intake-side-icon teal"><FileText size={17} /></span><div><p className="eyebrow">Admin queue</p><h2>Review submissions</h2></div><span className="sales-intake-count">{submissions.filter((submission) => submission.status === "PENDING_REVIEW").length}</span></div><div className="sales-intake-submission-list">{submissions.length ? submissions.map((submission) => <button className={`sales-intake-submission ${submission.id === selectedId ? "selected" : ""}`} type="button" key={submission.id} onClick={() => { setSelectedId(submission.id); setReviewNote(submission.reviewNote ?? ""); setInviteUrl(""); }}><span className="sales-intake-submission-mark">{submission.businessName.slice(0, 2).toUpperCase()}</span><span><strong>{submission.businessName}</strong><small>{submission.contactFirstName} {submission.contactLastName} · {new Date(submission.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small></span><em className={`status ${statusTone(submission.status)}`}>{statusLabel(submission.status)}</em></button>) : <div className="sales-intake-empty"><FileText size={17} /><span>No submissions yet.</span></div>}</div></section>
        {selectedSubmission ? <section className="card sales-intake-detail-card"><div className="sales-intake-detail-heading"><div><p className="eyebrow">Submission detail</p><h2>{selectedSubmission.businessName}</h2><p>{selectedSubmission.contactFirstName} {selectedSubmission.contactLastName} · {selectedSubmission.contactEmail}</p></div><span className={`status ${statusTone(selectedSubmission.status)}`}>{statusLabel(selectedSubmission.status)}</span></div><div className="sales-intake-detail-grid"><div><span>Reporting package</span><strong>{optionLabel(REPORTING_PACKAGE_OPTIONS, selectedSubmission.reportingPackage)}</strong></div><div><span>Google access</span><strong>{optionLabel(GOOGLE_ACCESS_OPTIONS, selectedSubmission.googleAccess)}</strong></div><div><span>Phone</span><strong>{selectedSubmission.businessPhone}</strong></div><div><span>Hours</span><strong>{selectedSubmission.businessHours}</strong></div><div><span>Business address</span><strong>{[selectedSubmission.addressLine1, selectedSubmission.addressLine2, selectedSubmission.addressCity, selectedSubmission.addressState, selectedSubmission.addressPostalCode].filter(Boolean).join(", ") || "Not provided"}</strong></div><div><span>Service area</span><strong>{selectedSubmission.serviceArea || "Not provided"}</strong></div><div><span>Team</span><strong>{optionLabel(SALES_TEAM_OPTIONS, selectedSubmission.salesTeam)}</strong></div><div><span>Sales agent</span><strong>{selectedSubmission.salesAgentName ?? selectedSubmission.salesOwner?.name ?? "Assigned admin"}</strong></div></div>{selectedSubmission.clientNotes ? <div className="sales-intake-detail-notes client"><span>Client notes</span><p>{selectedSubmission.clientNotes}</p></div> : null}{selectedSubmission.internalNotes ? <div className="sales-intake-detail-notes"><span>Internal notes</span><p>{selectedSubmission.internalNotes}</p></div> : null}{selectedSubmission.status === "PENDING_REVIEW" || selectedSubmission.status === "NEEDS_INFORMATION" ? <><label className="sales-intake-review-note">Review note {selectedSubmission.status === "PENDING_REVIEW" ? <span>Optional for approval</span> : <span>Required for this decision</span>}<textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} rows={3} placeholder="Add approval context or tell sales what is missing." /></label><div className="sales-intake-review-actions"><button className="button" type="button" onClick={() => void review("NEEDS_INFORMATION")} disabled={pending !== null}>Request information</button><button className="button" type="button" onClick={() => void review("REJECT")} disabled={pending !== null}>Reject</button><button className="button primary" type="button" onClick={() => void review("APPROVE")} disabled={pending !== null}>{pending === "review" ? <><Loader2 size={13} className="spin" /> Saving…</> : <><CheckCircle2 size={13} /> Approve and create workspace</>}</button></div></> : null}{inviteUrl ? <div className="sales-intake-invite-result"><div><strong>Secure invitation ready</strong><span>Send this one-time link to the client. It expires in seven days.</span></div><input value={inviteUrl} readOnly aria-label="Secure client invitation link" /><button className="button" type="button" onClick={() => void copyInvite()}><Copy size={13} /> Copy link</button><a className="button" href={inviteUrl} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Open</a></div> : null}</section> : null}
        </aside>
      </div>
    </div>
  </AppShell>;
}
