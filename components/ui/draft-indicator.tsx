"use client";

import { PenLine } from "lucide-react";

export function DraftIndicator({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`draft-indicator${compact ? " draft-indicator--compact" : ""}`}>
      <PenLine size={compact ? 10 : 12} />
      {!compact && "Draft"}
    </span>
  );
}

export function DraftBanner() {
  return (
    <div className="draft-banner">
      <PenLine size={14} />
      <span>
        <strong>Preview mode</strong> — this is the draft state, not visible to
        the client.
      </span>
    </div>
  );
}
