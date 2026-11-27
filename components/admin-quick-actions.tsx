"use client";

import Link from "next/link";
import { FileText, Plus, RefreshCw, Send, Upload, UsersRound } from "lucide-react";

const actions = [
  {
    label: "Add Client",
    description: "Create new workspace",
    href: "/admin/clients/new",
    icon: Plus,
    tone: "purple" as const,
  },
  {
    label: "Manage Clients",
    description: "View all workspaces",
    href: "/admin/clients",
    icon: UsersRound,
    tone: "teal" as const,
  },
  {
    label: "Import Data",
    description: "Upload CSV metrics",
    href: "/admin/clients",
    icon: Upload,
    tone: "orange" as const,
  },
  {
    label: "View Reports",
    description: "Published reports",
    href: "/admin/reports",
    icon: FileText,
    tone: "blue" as const,
  },
  {
    label: "Sync Health",
    description: "Integration status",
    href: "/admin/sync-health",
    icon: RefreshCw,
    tone: "teal" as const,
  },
  {
    label: "Sales Intake",
    description: "New leads",
    href: "/admin/sales-intake",
    icon: Send,
    tone: "purple" as const,
  },
];

export function AdminQuickActions() {
  return (
    <section className="admin-quick-actions" aria-label="Quick actions">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.label}
            className={`admin-quick-action admin-quick-action--${action.tone}`}
            href={action.href}
          >
            <span className="admin-quick-action__icon">
              <Icon size={18} />
            </span>
            <strong>{action.label}</strong>
            <small>{action.description}</small>
          </Link>
        );
      })}
    </section>
  );
}
