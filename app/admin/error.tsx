"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { AppShell } from "../../components/app-shell";
import { useReportError } from "../../lib/monitoring/report-error";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useReportError(error);
  return (
    <AppShell mode="admin">
      <main className="content error-content">
        <section className="card error-state" role="alert">
          <div className="error-icon">
            <AlertTriangle size={20} />
          </div>
          <p className="eyebrow">Admin workspace</p>
          <h1>Something went wrong</h1>
          <p>
            The workspace encountered an unexpected error. Your data is safe —
            try refreshing, and contact support if the problem persists.
          </p>
          <button
            type="button"
            className="button primary"
            onClick={() => reset()}
          >
            <RefreshCw size={14} /> Try again
          </button>
        </section>
      </main>
    </AppShell>
  );
}
