"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AppShell } from "./app-shell";
import { AgencyPulseSkeleton, TableSkeleton, Skeleton, SkeletonCard } from "./skeleton";

export function AdminSkeleton() {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setTimedOut(true), 6000);
    return () => window.clearTimeout(timeout);
  }, []);

  if (timedOut) {
    return <AppShell mode="admin">
      <div className="content loading-content" aria-label="Loading admin dashboard" aria-live="polite" role="status">
        <div className="loading-heading"><p className="eyebrow">CRM workspace</p><h1>The workspace is taking longer than expected</h1><p>Check your connection and try again.</p><button className="button primary" type="button" onClick={() => window.location.reload()}><RefreshCw size={14} /> Retry loading</button></div>
      </div>
    </AppShell>;
  }

  return <AppShell mode="admin">
    <div className="content admin-dashboard--loading" aria-label="Loading admin dashboard" aria-live="polite" role="status">
      <div className="page-heading">
        <div>
          <Skeleton width="110px" height="10px" />
          <Skeleton width="240px" height="34px" radius="10px" />
          <Skeleton width="420px" height="13px" />
        </div>
      </div>
      <AgencyPulseSkeleton />
      <div className="admin-two-col">
        <SkeletonCard rows={4} className="skeleton-panel" />
        <SkeletonCard rows={4} className="skeleton-panel" />
      </div>
      <TableSkeleton rows={4} />
    </div>
  </AppShell>;
}
