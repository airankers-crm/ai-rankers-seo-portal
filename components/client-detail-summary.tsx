"use client";

import { Building2, CheckCircle2, Clock3, FileText, Globe2, Mail, MapPin, Phone, UsersRound } from "lucide-react";
import { useState } from "react";
import { InlineEdit } from "./inline-edit";

type ClientSummaryProps = {
  clientId: string;
  businessName: string;
  websiteUrl: string | null;
  contactEmail: string | null;
  businessPhone: string | null;
  serviceArea: string | null;
  businessHours: string | null;
  timezone: string;
  portalReady: boolean;
  missingCount: number;
  enabledServiceCount: number;
  userCount: number;
  reportCount: number;
};

export function ClientDetailSummary({
  clientId,
  businessName,
  websiteUrl,
  contactEmail,
  businessPhone,
  serviceArea,
  businessHours,
  timezone,
  portalReady,
  missingCount,
  enabledServiceCount,
  userCount,
  reportCount,
}: ClientSummaryProps) {
  const [fields, setFields] = useState({
    businessName,
    websiteUrl: websiteUrl ?? "",
    contactEmail: contactEmail ?? "",
    businessPhone: businessPhone ?? "",
    serviceArea: serviceArea ?? "",
    businessHours: businessHours ?? "",
    timezone,
  });

  function update(field: string, value: string) {
    setFields((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <section className="card panel setup-side-card workspace-summary-card">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Workspace overview</p>
          <h2>Workspace summary</h2>
          <p>Click any value to edit it in place.</p>
        </div>
      </div>

      <div className="workspace-summary-status">
        <span className={`status ${portalReady ? "complete" : "progress"}`}>
          {portalReady ? "Ready for invite" : "Setup in progress"}
        </span>
        <span>
          {enabledServiceCount} reporting{" "}
          {enabledServiceCount === 1 ? "service" : "services"} selected
        </span>
      </div>

      <div className="detail-list">
        <div className="detail-row">
          <Building2 size={15} />
          <span>Business</span>
          <InlineEdit
            value={fields.businessName}
            field="businessName"
            clientId={clientId}
            label="Business name"
            placeholder="Business name"
            maxLength={120}
            validate={(v) =>
              v.length < 2 ? "Business name must be at least 2 characters" : null
            }
            onSaved={(v) => update("businessName", v)}
          />
        </div>

        <div className="detail-row">
          <CheckCircle2 size={15} />
          <span>Portal readiness</span>
          <strong
            className={portalReady ? "readiness-complete" : "readiness-pending"}
          >
            {portalReady
              ? "Ready for invite"
              : `${missingCount} required ${missingCount === 1 ? "item" : "items"} missing`}
          </strong>
        </div>

        <div className="detail-row">
          <Globe2 size={15} />
          <span>Website</span>
          <InlineEdit
            value={fields.websiteUrl}
            field="websiteUrl"
            clientId={clientId}
            label="Website URL"
            type="url"
            placeholder="https://example.com"
            onSaved={(v) => update("websiteUrl", v)}
          />
        </div>

        <div className="detail-row">
          <Phone size={15} />
          <span>Phone</span>
          <InlineEdit
            value={fields.businessPhone}
            field="businessPhone"
            clientId={clientId}
            label="Phone"
            type="tel"
            placeholder="(555) 123-4567"
            maxLength={40}
            onSaved={(v) => update("businessPhone", v)}
          />
        </div>

        <div className="detail-row">
          <MapPin size={15} />
          <span>Service area</span>
          <InlineEdit
            value={fields.serviceArea}
            field="serviceArea"
            clientId={clientId}
            label="Service area"
            placeholder="e.g. New York Metro"
            maxLength={160}
            onSaved={(v) => update("serviceArea", v)}
          />
        </div>

        <div className="detail-row">
          <Clock3 size={15} />
          <span>Hours</span>
          <InlineEdit
            value={fields.businessHours}
            field="businessHours"
            clientId={clientId}
            label="Business hours"
            placeholder="e.g. Mon–Fri 9am–5pm"
            maxLength={160}
            onSaved={(v) => update("businessHours", v)}
          />
        </div>

        <div className="detail-row">
          <Mail size={15} />
          <span>Contact email</span>
          <InlineEdit
            value={fields.contactEmail}
            field="contactEmail"
            clientId={clientId}
            label="Contact email"
            type="email"
            placeholder="contact@example.com"
            validate={(v) =>
              v && !/^\S+@\S+\.\S+$/.test(v)
                ? "Please enter a valid email address"
                : null
            }
            onSaved={(v) => update("contactEmail", v)}
          />
        </div>

        <div className="detail-row">
          <UsersRound size={15} />
          <span>Portal users</span>
          <strong>{userCount}</strong>
        </div>

        <div className="detail-row">
          <FileText size={15} />
          <span>Reports</span>
          <strong>{reportCount}</strong>
        </div>
      </div>
    </section>
  );
}
