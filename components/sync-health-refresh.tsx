"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function SyncHealthRefresh({ intervalMs = 30_000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [lastRefresh, setLastRefresh] = useState(Date.now());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      router.refresh();
      setLastRefresh(Date.now());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs]);

  function handleManualRefresh() {
    setRefreshing(true);
    router.refresh();
    setLastRefresh(Date.now());
    window.setTimeout(() => setRefreshing(false), 600);
  }

  const ago = Math.round((Date.now() - lastRefresh) / 1000);

  return (
    <div className="sync-refresh-bar">
      <span className="sync-refresh-status">Auto-refresh every {Math.round(intervalMs / 1000)}s</span>
      <button className="button secondary sync-refresh-btn" type="button" onClick={handleManualRefresh} disabled={refreshing} aria-label="Refresh sync data">
        <RefreshCw size={13} className={refreshing ? "spinning" : ""} /> Refresh now
      </button>
    </div>
  );
}
