"use client";

import { Clock, FileText, PencilLine, Plus, RefreshCw, ShieldCheck, Trash2, UserPlus } from "lucide-react";

export type ActivityItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorName: string;
  clientName: string | null;
  createdAt: string;
};

const actionIcons: Record<string, typeof FileText> = {
  CREATE: Plus,
  UPDATE: PencilLine,
  DELETE: Trash2,
  PUBLISH: FileText,
  SYNC: RefreshCw,
  INVITE: UserPlus,
  RESET: ShieldCheck,
};

function formatAction(action: string, entityType: string): string {
  const entity = entityType.toLowerCase().replace(/_/g, " ");
  switch (action) {
    case "CREATE":
      return `Created ${entity}`;
    case "UPDATE":
      return `Updated ${entity}`;
    case "DELETE":
      return `Deleted ${entity}`;
    case "PUBLISH":
      return `Published ${entity}`;
    case "SYNC":
      return `Synced ${entity}`;
    case "INVITE":
      return `Sent invite`;
    case "RESET":
      return `Reset ${entity}`;
    default:
      return `${action} ${entity}`;
  }
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function AdminActivityFeed({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <section
        className="card panel admin-activity"
        aria-labelledby="activity-title"
      >
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Operations</p>
            <h2 id="activity-title">Recent activity</h2>
          </div>
        </div>
        <div className="admin-activity__empty">
          <Clock size={20} />
          <p>No recent activity to show.</p>
        </div>
      </section>
    );
  }

  return (
    <section
      className="card panel admin-activity"
      aria-labelledby="activity-title"
    >
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Operations</p>
          <h2 id="activity-title">Recent activity</h2>
          <p>Latest actions across all client workspaces.</p>
        </div>
      </div>
      <div className="admin-activity__list">
        {items.map((item) => {
          const Icon = actionIcons[item.action] ?? PencilLine;
          return (
            <div className="admin-activity__item" key={item.id}>
              <span className="admin-activity__icon">
                <Icon size={14} />
              </span>
              <div className="admin-activity__content">
                <strong>{formatAction(item.action, item.entityType)}</strong>
                <span className="admin-activity__meta">
                  {item.actorName}
                  {item.clientName && (
                    <>
                      {" "}
                      · <span>{item.clientName}</span>
                    </>
                  )}
                </span>
              </div>
              <time className="admin-activity__time">
                {timeAgo(item.createdAt)}
              </time>
            </div>
          );
        })}
      </div>
    </section>
  );
}
