"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { AppShell } from "../../../../components/app-shell";

export default function ClientDetailError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <AppShell mode="admin">
      <main className="content error-content">
        <section className="card error-state" role="alert">
          <div className="error-icon">
            <AlertTriangle size={20} />
          </div>
          <p className="eyebrow">Client workspace</p>
          <h1>Couldn't load this client</h1>
          <p>
            The client workspace failed to load. This can happen if the
            workspace was recently modified or a data source timed out.
          </p>
          <div className="error-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => reset()}
            >
              <RefreshCw size={14} /> Try again
            </button>
            <Link className="button" href="/admin/clients">
              <ArrowLeft size={14} /> Back to clients
            </Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
