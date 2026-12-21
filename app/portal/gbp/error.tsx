"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { AppShell } from "../../../components/app-shell";
import { useReportError } from "../../../lib/monitoring/report-error";

export default function GbpError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useReportError(error);
  return <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38">
    <main className="content error-content">
      <section className="card error-state" role="alert">
        <div className="error-icon"><AlertTriangle size={20} /></div>
        <p className="eyebrow">Google Business Profile</p>
        <h1>We couldn't load your GBP data.</h1>
        <p>Your data is safe. Try refreshing, and contact your SEO team if the problem continues.</p>
        <button type="button" className="button primary" onClick={() => reset()}><RefreshCw size={14} /> Try again</button>
      </section>
    </main>
  </AppShell>;
}
