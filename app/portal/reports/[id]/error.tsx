"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { AppShell } from "../../../../components/app-shell";

export default function ReportDetailError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38" activeNav="Reports">
      <main className="content error-content">
        <section className="card error-state" role="alert">
          <div className="error-icon">
            <AlertTriangle size={20} />
          </div>
          <p className="eyebrow">Client report</p>
          <h1>Report couldn't be loaded</h1>
          <p>
            This report may have been removed or is temporarily unavailable.
            Try again, or return to the reports list.
          </p>
          <div className="error-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => reset()}
            >
              <RefreshCw size={14} /> Try again
            </button>
            <Link className="button" href="/portal/reports">
              <ArrowLeft size={14} /> All reports
            </Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
