"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AppShell } from "./app-shell";
import { HeroStatsSkeleton, KpiGridSkeleton, ChartPanelSkeleton, SkeletonCard, Skeleton } from "./skeleton";

export function PortalSkeleton() {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setTimedOut(true), 6000);
    return () => window.clearTimeout(timeout);
  }, []);

  if (timedOut) {
    return <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38">
      <div className="content loading-content" aria-label="Loading client portal dashboard" aria-live="polite" role="status">
        <div className="loading-heading"><p className="eyebrow">Client portal</p><h1>The dashboard is taking longer than expected</h1><p>The workspace did not finish loading. Check your connection and try again.</p><button className="button primary" type="button" onClick={() => window.location.reload()}><RefreshCw size={14} /> Retry loading</button></div>
      </div>
    </AppShell>;
  }

  return <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38">
    <div className="content overview-dashboard overview-dashboard--loading" aria-label="Loading client portal dashboard" aria-live="polite" role="status">
      <div className="overview-heading">
        <div>
          <Skeleton width="150px" height="10px" />
          <Skeleton width="340px" height="34px" radius="10px" />
          <Skeleton width="420px" height="13px" />
        </div>
      </div>
      <HeroStatsSkeleton />
      <KpiGridSkeleton count={6} />
      <div className="overview-main-grid">
        <ChartPanelSkeleton />
        <SkeletonCard rows={2} />
      </div>
    </div>
  </AppShell>;
}
