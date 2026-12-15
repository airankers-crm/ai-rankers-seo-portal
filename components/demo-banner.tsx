"use client";

import { useRouter } from "next/navigation";
import { Eye, LogOut } from "lucide-react";
import { useState } from "react";

export function DemoBanner() {
  const router = useRouter();
  const [exiting, setExiting] = useState(false);

  async function exitDemo() {
    setExiting(true);
    await fetch("/api/demo", { method: "DELETE" });
    router.push("/demo");
  }

  return (
    <div className="demo-banner">
      <div className="demo-banner-content">
        <Eye size={14} />
        <span><strong>Demo mode</strong> — You are viewing sample data for Tony Roofing</span>
      </div>
      <button className="demo-banner-exit" type="button" onClick={exitDemo} disabled={exiting}>
        <LogOut size={12} />
        {exiting ? "Exiting…" : "Exit demo"}
      </button>
    </div>
  );
}
