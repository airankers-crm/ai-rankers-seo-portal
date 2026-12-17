"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { CheckCircle2, Globe2, Link2, Loader2, Mail, MapPin, Phone, Plus, Send, ShieldCheck, Trash2, Upload, UserRound } from "lucide-react";
import { BusinessHoursEditor } from "./business-hours-editor";
import { ServiceAreaEditor } from "./service-area-editor";
import { COUNTRY_OPTIONS, createDefaultBusinessHoursSchedule, formatBusinessHours, formatServiceArea, getPostalCodePlaceholder, getRegionLabel, getRegionOptions, getRegionPlaceholder, GOOGLE_ACCESS_OPTIONS, REPORT_TIMELINE_OPTIONS, REPORTING_PACKAGE_OPTIONS, SALES_TEAM_OPTIONS, validateSalesIntake, type BusinessHoursMode, type BusinessHoursSchedule, type SalesIntakeErrors, type SalesIntakeFormValues } from "../lib/sales-intake";

const TIMEZONE_OPTIONS = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "Europe/London",
  "Asia/Singapore",
];

const initialForm: SalesIntakeFormValues = {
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
  timezone: "America/Los_Angeles",
  reportingPackage: "ALL",
  googleAccess: "NOT_NOW",
  salesAgentId: "",
  salesAgentName: "",
  salesTeam: "SALES",
  clientNotes: "",
  internalNotes: "",
  consent: false,
};

export function ClientAccessRequestForm() {
  const [values, setValues] = useState(initialForm);
  const [errors, setErrors] = useState<SalesIntakeErrors>({});
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [documents, setDocuments] = useState<File[]>([]);

  function addProfileLink() {
    setValues((current) => ({ ...current, profileLinks: [...current.profileLinks, ""] }));
  }

  function updateProfileLink(index: number, value: string) {
    setValues((current) => {
      const links = [...current.profileLinks];
      links[index] = value;
      return { ...current, profileLinks: links };
    });
  }

  function removeProfileLink(index: number) {
    setValues((current) => ({
      ...current,
      profileLinks: current.profileLinks.filter((_, i) => i !== index),
    }));
  }

  function handleDocuments(fileList: FileList | null) {
    if (!fileList) return;
    const newFiles = Array.from(fileList).filter((f) => f.size <= 10 * 1024 * 1024);
    setDocuments((current) => [...current, ...newFiles].slice(0, 5));
  }

  function removeDocument(index: number) {
    setDocuments((current) => current.filter((_, i) => i !== index));
  }

  const packageDefinition = REPORTING_PACKAGE_OPTIONS.find((option) => option.value === values.reportingPackage) ?? REPORTING_PACKAGE_OPTIONS[0];
  const regionOptions = getRegionOptions(values.addressCountry);
  const regionLabel = getRegionLabel(values.addressCountry);
  const regionPlaceholder = getRegionPlaceholder(values.addressCountry);
  const postalCodePlaceholder = getPostalCodePlaceholder(values.addressCountry);

  function updateCountry(country: string) {
    setValues((current) => ({ ...current, addressCountry: country, addressState: "", serviceArea: "", serviceAreaState: "", serviceAreaCities: [] }));
    setErrors((current) => ({ ...current, addressCountry: undefined, addressState: undefined, addressPostalCode: undefined, serviceArea: undefined, serviceAreaState: undefined, serviceAreaCities: undefined, form: undefined }));
  }

  function updateBusinessHours(mode: BusinessHoursMode, schedule: BusinessHoursSchedule) {
    setValues((current) => ({ ...current, businessHoursMode: mode, businessHoursSchedule: schedule, businessHours: formatBusinessHours(mode, schedule) }));
    setErrors((current) => ({ ...current, businessHours: undefined, form: undefined }));
  }

  function updateServiceArea(state: string, cities: string[]) {
    setValues((current) => ({ ...current, serviceAreaState: state, serviceAreaCities: cities, serviceArea: formatServiceArea(state, cities, current.addressCountry) }));
    setErrors((current) => ({ ...current, serviceArea: undefined, serviceAreaState: undefined, serviceAreaCities: undefined, form: undefined }));
  }

  function update<K extends keyof SalesIntakeFormValues>(field: K, value: SalesIntakeFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submissionValues = { ...values, businessHours: formatBusinessHours(values.businessHoursMode, values.businessHoursSchedule) };
    const validationErrors = validateSalesIntake(submissionValues);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length || pending) return;

    setPending(true);
    try {
      const formData = new FormData();
      formData.append("data", JSON.stringify(submissionValues));
      for (const doc of documents) {
        formData.append("documents", doc);
      }
      const response = await fetch("/api/client-intake", {
        method: "POST",
        body: formData,
      });
      const body = await response.json().catch(() => null) as { error?: string; fields?: SalesIntakeErrors } | null;
      if (!response.ok) {
        setErrors({ ...(body?.fields ?? {}), form: body?.error ?? "We could not submit your request." });
        return;
      }
      setSubmitted(true);
    } catch {
      setErrors({ form: "We could not reach the request service. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  }

  if (submitted) {
    return (
      <main className="auth-page client-intake-page">
        <section className="client-intake-success-shell" aria-labelledby="client-intake-success-title">
          <Link className="client-intake-logo" href="/" aria-label="The AI Rankers home">
            <Image src="/branding/ai-rankers/brand_logo.webp" alt="The AI Rankers" width={183} height={59} priority />
          </Link>
          <div className="client-intake-success-icon"><CheckCircle2 size={28} /></div>
          <p className="eyebrow">Request received</p>
          <h1 id="client-intake-success-title">We have your business details.</h1>
          <p className="client-intake-success-copy">Our team will review the request and send a secure client portal invitation to {values.contactEmail}. You will create your password when you accept the invitation.</p>
          <div className="client-intake-success-steps">
            <span><strong>01</strong> Our team reviews the request</span>
            <span><strong>02</strong> Your workspace is prepared</span>
            <span><strong>03</strong> You receive a secure invitation</span>
          </div>
          <Link className="button primary" href="/login">Return to client sign in</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page client-intake-page">
      <div className="client-intake-shell">
        <div className="client-intake-topbar">
          <Link className="client-intake-logo" href="/" aria-label="The AI Rankers home">
            <Image src="/branding/ai-rankers/brand_logo.webp" alt="The AI Rankers" width={183} height={59} priority />
          </Link>
          <Link className="client-intake-signin" href="/login">Already have access? <span>Sign in</span></Link>
        </div>

        <header className="client-intake-heading">
          <div>
            <span className="client-intake-eyebrow"><span /> Client portal access</span>
            <h1>Tell us about your business.</h1>
            <p>Share the essentials once and our team will prepare the right reporting workspace for you.</p>
          </div>
          <div className="client-intake-heading-badge"><ShieldCheck size={15} /><span>Secure request</span><small>No passwords or API keys</small></div>
        </header>

        <nav className="client-intake-form-nav" aria-label="Request sections">
          <a href="#client-business-profile"><span>01</span><strong>Business profile</strong><small>Identity and contact</small></a>
          <a href="#client-business-context"><span>02</span><strong>Business context</strong><small>Location and hours</small></a>
          <a href="#client-reporting-plan"><span>03</span><strong>Reporting plan</strong><small>Services and access</small></a>
          <a href="#client-notes"><span>04</span><strong>Final details</strong><small>Notes and confirmation</small></a>
        </nav>

        <div className="client-intake-layout">
          <section className="card client-intake-form-card" aria-labelledby="client-intake-form-title">
            <div className="client-intake-section-heading" id="client-business-profile">
              <div>
                <p className="eyebrow">Business profile</p>
                <h2 id="client-intake-form-title">Your business and primary contact</h2>
                <p>Required fields help us prepare a complete client workspace. We will confirm everything before access is created.</p>
              </div>
              <span className="client-intake-required-note">Required fields</span>
            </div>

            <form className="sales-intake-form client-intake-form" onSubmit={submit} noValidate>
              <div className="sales-intake-field-grid">
                <label className="sales-intake-field-wide">Business name <span>Required</span>
                  <div className={`sales-intake-input ${errors.businessName ? "has-error" : ""}`}><Globe2 size={16} /><input value={values.businessName} onChange={(event) => update("businessName", event.target.value)} placeholder="Tony Roofing" maxLength={120} autoComplete="organization" /></div>
                  {errors.businessName ? <small className="sales-intake-error">{errors.businessName}</small> : <small>Use the name your customers know.</small>}
                </label>
                <label>First name <span>Required</span>
                  <div className={`sales-intake-input ${errors.contactFirstName ? "has-error" : ""}`}><UserRound size={16} /><input value={values.contactFirstName} onChange={(event) => update("contactFirstName", event.target.value)} placeholder="Tony" autoComplete="given-name" /></div>
                  {errors.contactFirstName ? <small className="sales-intake-error">{errors.contactFirstName}</small> : null}
                </label>
                <label>Last name <span>Required</span>
                  <div className={`sales-intake-input ${errors.contactLastName ? "has-error" : ""}`}><UserRound size={16} /><input value={values.contactLastName} onChange={(event) => update("contactLastName", event.target.value)} placeholder="Reed" autoComplete="family-name" /></div>
                  {errors.contactLastName ? <small className="sales-intake-error">{errors.contactLastName}</small> : null}
                </label>
                <label>Work email <span>Required</span>
                  <div className={`sales-intake-input ${errors.contactEmail ? "has-error" : ""}`}><Mail size={16} /><input type="email" value={values.contactEmail} onChange={(event) => update("contactEmail", event.target.value)} placeholder="tony@client.com" autoComplete="email" /></div>
                  {errors.contactEmail ? <small className="sales-intake-error">{errors.contactEmail}</small> : null}
                </label>
                <label>Job title <span>Optional</span>
                  <div className="sales-intake-input"><UserRound size={16} /><input value={values.contactJobTitle} onChange={(event) => update("contactJobTitle", event.target.value)} placeholder="Owner" autoComplete="organization-title" /></div>
                </label>
                <label>Secondary email <span>Optional</span>
                  <div className="sales-intake-input"><Mail size={16} /><input type="email" value={values.secondaryEmail} onChange={(event) => update("secondaryEmail", event.target.value)} placeholder="backup@client.com" autoComplete="email" /></div>
                  <small>An alternate email for report delivery or access.</small>
                </label>
                <label>Secondary phone <span>Optional</span>
                  <div className="sales-intake-input"><Phone size={16} /><input type="tel" value={values.secondaryPhone} onChange={(event) => update("secondaryPhone", event.target.value)} placeholder="+1 (555) 000-0000" autoComplete="tel" /></div>
                </label>
              </div>

              <div className="sales-intake-divider" />
              <div className="client-intake-section-heading compact"><div><p className="eyebrow">Dashboard access</p><h2>SEO Dashboard login email</h2><p>Enter the email you want to use to sign into the SEO dashboard. A temporary password will be sent to this email once approved.</p></div></div>
              <div className="sales-intake-fields">
                <label>Dashboard access email <span>Required</span>
                  <div className="sales-intake-input"><Mail size={16} /><input type="email" value={values.dashboardEmail} onChange={(event) => update("dashboardEmail", event.target.value)} placeholder="login@client.com" autoComplete="email" /></div>
                  <small>This email will receive your temporary password after approval.</small>
                </label>
              </div>

              <div className="sales-intake-divider" />
              <div className="client-intake-section-heading compact"><div><p className="eyebrow">Profile links</p><h2>Social and web profiles</h2><p>Add your Facebook, website, LinkedIn, or any other profile links.</p></div></div>
              <div className="intake-profile-links">
                {values.profileLinks.map((link, index) => (
                  <div key={index} className="intake-profile-link-row">
                    <div className="sales-intake-input"><Link2 size={16} /><input type="url" value={link} onChange={(event) => updateProfileLink(index, event.target.value)} placeholder="https://facebook.com/yourbusiness" /></div>
                    {values.profileLinks.length > 1 && (
                      <button className="intake-profile-link-remove" type="button" aria-label="Remove link" onClick={() => removeProfileLink(index)}><Trash2 size={14} /></button>
                    )}
                  </div>
                ))}
                <button className="button secondary intake-add-link-btn" type="button" onClick={addProfileLink}><Plus size={14} /> Add another link</button>
              </div>

              <div className="sales-intake-divider" />
              <div className="client-intake-section-heading compact"><div><p className="eyebrow">Documents</p><h2>Upload supporting files</h2><p>Share contracts, briefs, or any documents for the team to review. Max 5 files, 10 MB each.</p></div></div>
              <div className="intake-document-upload">
                <label className="intake-upload-area">
                  <Upload size={20} />
                  <span>Click to upload or drag files here</span>
                  <small>PDF, DOC, DOCX, XLS, XLSX, PNG, JPG — up to 10 MB each</small>
                  <input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={(event) => handleDocuments(event.target.files)} className="sr-only" />
                </label>
                {documents.length > 0 && (
                  <div className="intake-document-list">
                    {documents.map((file, index) => (
                      <div key={`${file.name}-${index}`} className="intake-document-item">
                        <span className="intake-document-name">{file.name}</span>
                        <span className="intake-document-size">{(file.size / 1024).toFixed(0)} KB</span>
                        <button type="button" className="intake-document-remove" aria-label={`Remove ${file.name}`} onClick={() => removeDocument(index)}><Trash2 size={13} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sales-intake-divider" />
              <div className="client-intake-section-heading compact" id="client-business-context"><div><p className="eyebrow">Business context</p><h2>Help us understand your operation</h2><p>These details make the workspace useful from the first login.</p></div></div>
              <div className="sales-intake-field-grid">
                <label>Business phone <span>Required</span>
                  <div className={`sales-intake-input ${errors.businessPhone ? "has-error" : ""}`}><Phone size={16} /><input type="tel" value={values.businessPhone} onChange={(event) => update("businessPhone", event.target.value)} placeholder="+1 (555) 555-5555" autoComplete="tel" /></div>
                  {errors.businessPhone ? <small className="sales-intake-error">{errors.businessPhone}</small> : null}
                </label>
                <div className="sales-intake-field-wide"><label>Business hours <span>Required</span></label><BusinessHoursEditor mode={values.businessHoursMode} schedule={values.businessHoursSchedule} error={errors.businessHours} onModeChange={(mode) => updateBusinessHours(mode, values.businessHoursSchedule)} onScheduleChange={(schedule) => updateBusinessHours(values.businessHoursMode, schedule)} /></div>
                <label>Website URL <span>{packageDefinition.website ? "Required for package" : "Optional"}</span>
                  <div className={`sales-intake-input ${errors.websiteUrl ? "has-error" : ""}`}><Globe2 size={16} /><input type="url" value={values.websiteUrl} onChange={(event) => update("websiteUrl", event.target.value)} placeholder="https://example.com" autoComplete="url" /></div>
                  {errors.websiteUrl ? <small className="sales-intake-error">{errors.websiteUrl}</small> : null}
                </label>
                <label className="sales-intake-field-wide">Address line 1 <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span>
                  <div className={`sales-intake-input ${errors.addressLine1 ? "has-error" : ""}`}><MapPin size={16} /><input value={values.addressLine1} onChange={(event) => update("addressLine1", event.target.value)} placeholder="123 Main Street" autoComplete="street-address" /></div>
                  {errors.addressLine1 ? <small className="sales-intake-error">{errors.addressLine1}</small> : <small>Use the official physical business address in the selected country.</small>}
                </label>
                <label>Address line 2 <span>Optional</span>
                  <div className="sales-intake-input"><MapPin size={16} /><input value={values.addressLine2} onChange={(event) => update("addressLine2", event.target.value)} placeholder="Suite 200" autoComplete="address-line2" /></div>
                </label>
                <label>Country <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span>
                  <select className={errors.addressCountry ? "has-error" : ""} value={values.addressCountry} onChange={(event) => updateCountry(event.target.value)}><option value="">Choose a country</option>{COUNTRY_OPTIONS.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>
                  {errors.addressCountry ? <small className="sales-intake-error">{errors.addressCountry}</small> : null}
                </label>
                <label>City <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span>
                  <div className={`sales-intake-input ${errors.addressCity ? "has-error" : ""}`}><MapPin size={16} /><input value={values.addressCity} onChange={(event) => update("addressCity", event.target.value)} placeholder="Seattle" autoComplete="address-level2" /></div>
                  {errors.addressCity ? <small className="sales-intake-error">{errors.addressCity}</small> : null}
                </label>
                <label>{regionLabel} <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span>
                  {regionOptions.length ? <select className={errors.addressState ? "has-error" : ""} value={values.addressState} onChange={(event) => update("addressState", event.target.value)}><option value="">{regionPlaceholder}</option>{regionOptions.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select> : <div className={`sales-intake-input ${errors.addressState ? "has-error" : ""}`}><input value={values.addressState} onChange={(event) => update("addressState", event.target.value)} placeholder={regionPlaceholder} autoComplete="address-level1" /></div>}
                  {errors.addressState ? <small className="sales-intake-error">{errors.addressState}</small> : null}
                </label>
                <label>ZIP / postal code <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span>
                  <div className={`sales-intake-input ${errors.addressPostalCode ? "has-error" : ""}`}><input inputMode={values.addressCountry === "US" ? "numeric" : "text"} value={values.addressPostalCode} onChange={(event) => update("addressPostalCode", event.target.value)} placeholder={postalCodePlaceholder} autoComplete="postal-code" /></div>
                  {errors.addressPostalCode ? <small className="sales-intake-error">{errors.addressPostalCode}</small> : null}
                </label>
                <div className="sales-intake-field-wide"><label>Service area <span>{packageDefinition.gbp ? "Required for GBP" : "Optional"}</span></label><ServiceAreaEditor country={values.addressCountry} state={values.serviceAreaState} cities={values.serviceAreaCities} stateError={errors.serviceAreaState} citiesError={errors.serviceAreaCities} onStateChange={(state) => updateServiceArea(state, values.serviceAreaCities)} onCitiesChange={(cities) => updateServiceArea(values.serviceAreaState, cities)} /></div>
                <label>Reporting timezone <span>Required</span>
                  <select className={errors.timezone ? "has-error" : ""} value={values.timezone} onChange={(event) => update("timezone", event.target.value)}>{TIMEZONE_OPTIONS.map((timezone) => <option key={timezone}>{timezone}</option>)}</select>
                  {errors.timezone ? <small className="sales-intake-error">{errors.timezone}</small> : null}
                </label>
              </div>

              <div className="sales-intake-field-grid client-intake-routing-fields">
                <label>Team <span>Required</span>
                  <select className={errors.salesTeam ? "has-error" : ""} value={values.salesTeam} onChange={(event) => update("salesTeam", event.target.value)}>{SALES_TEAM_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                  {errors.salesTeam ? <small className="sales-intake-error">{errors.salesTeam}</small> : <small>Choose the team you are working with.</small>}
                </label>
                <label>Sales agent <span>Optional</span>
                  <div className="sales-intake-input"><UserRound size={16} /><input value={values.salesAgentName} onChange={(event) => update("salesAgentName", event.target.value)} placeholder="If someone referred you, add their name" /></div>
                  <small>If you already have an AI Rankers contact, add their name.</small>
                </label>
              </div>

              <div className="sales-intake-divider" />
              <div className="client-intake-section-heading compact" id="client-reporting-plan"><div><p className="eyebrow">Reporting plan</p><h2>Choose where you want to start</h2><p>You can change the scope with our team before the workspace is published.</p></div></div>
              <div className="sales-intake-field-grid">
                <label>Reporting package <span>Required</span>
                  <select className={errors.reportingPackage ? "has-error" : ""} value={values.reportingPackage} onChange={(event) => update("reportingPackage", event.target.value)}>{REPORTING_PACKAGE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                  {errors.reportingPackage ? <small className="sales-intake-error">{errors.reportingPackage}</small> : null}
                </label>
                <label>Report timeline <span>Required</span>
                  <select value={values.reportTimeline} onChange={(event) => update("reportTimeline", event.target.value)}>{REPORT_TIMELINE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                  <small>How often you want to receive performance reports.</small>
                </label>
                {values.reportingPackage === "CUSTOM" && (
                  <label className="sales-intake-field-wide">Custom services <span>Required for custom package</span>
                    <textarea value={values.customServices} onChange={(event) => update("customServices", event.target.value)} maxLength={2000} rows={3} placeholder="Describe the services you need — e.g. content audits, backlink monitoring, citation management, custom keyword tracking…" />
                    <small>Tell us exactly what reporting or SEO services you are looking for.</small>
                  </label>
                )}
                <label>Google connection plan <span>Optional</span>
                  <select className={errors.googleAccess ? "has-error" : ""} value={values.googleAccess} onChange={(event) => update("googleAccess", event.target.value)}>{GOOGLE_ACCESS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                  {errors.googleAccess ? <small className="sales-intake-error">{errors.googleAccess}</small> : <small>Google authorization happens later. Never share a password.</small>}
                </label>
              </div>

              <div className="sales-intake-divider" />
              <div className="client-intake-section-heading compact" id="client-notes"><div><p className="eyebrow">Notes</p><h2>Anything else we should know?</h2><p>Share your goals, priorities, timing, or any context that will help us prepare your workspace.</p></div><span className="client-intake-notes-badge">Optional</span></div>
              <label className="sales-intake-notes client-intake-notes-field">Notes <span>Optional</span><textarea value={values.clientNotes} onChange={(event) => update("clientNotes", event.target.value)} maxLength={4000} rows={5} placeholder="Tell us about your goals, priorities, timing, services, or anything else the team should know." /></label>

              <label className="sales-intake-consent"><input type="checkbox" checked={values.consent} onChange={(event) => update("consent", event.target.checked)} /><span>I confirm that I provided these details and authorize The AI Rankers team to contact me about this request.</span></label>
              {errors.consent ? <small className="sales-intake-error">{errors.consent}</small> : null}
              {errors.form ? <p className="sales-intake-form-error" role="alert">{errors.form}</p> : null}
              <div className="client-intake-form-actions"><span><ShieldCheck size={14} /> Your request stays private until our team reviews it.</span><button className="button primary" type="submit" disabled={pending}>{pending ? <><Loader2 size={14} className="spin" /> Sending request…</> : <><Send size={14} /> Request client access</>}</button></div>
            </form>
          </section>
        </div>

        <footer className="client-intake-footer"><span>Need help? <a href="mailto:support@theairankers.com">Contact support</a></span><span><Link href="/privacy">Privacy</Link><i>·</i><Link href="/terms">Terms</Link></span></footer>
      </div>
    </main>
  );
}
