"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export type ClientHealth = {
  id: string;
  businessName: string;
  initials: string;
  status: "Active" | "Paused";
  health: "green" | "yellow" | "red";
  healthReason: string;
  draftCount: number;
  lastPublished: string;
  services: string[];
};

function healthLabel(health: ClientHealth["health"]): string {
  switch (health) {
    case "green":
      return "Healthy";
    case "yellow":
      return "Needs attention";
    case "red":
      return "Action required";
  }
}

export function deriveHealth(client: {
  status: string;
  draftCount?: number;
  lastPublished: string;
}): { health: ClientHealth["health"]; healthReason: string } {
  if (client.status === "Paused") {
    return { health: "red", healthReason: "Workspace paused" };
  }
  if (client.lastPublished === "Not published") {
    return { health: "red", healthReason: "Never published" };
  }
  const drafts = client.draftCount ?? 0;
  if (drafts > 5) {
    return { health: "yellow", healthReason: `${drafts} drafts pending` };
  }
  if (drafts > 0) {
    return { health: "yellow", healthReason: `${drafts} unpublished changes` };
  }
  return { health: "green", healthReason: "Up to date" };
}

export function AdminClientHealth({ clients }: { clients: ClientHealth[] }) {
  const greenCount = clients.filter((c) => c.health === "green").length;
  const yellowCount = clients.filter((c) => c.health === "yellow").length;
  const redCount = clients.filter((c) => c.health === "red").length;

  return (
    <section
      className="card panel admin-health"
      aria-labelledby="health-title"
    >
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Client health</p>
          <h2 id="health-title">Workspace status</h2>
          <p>At-a-glance health of every client workspace.</p>
        </div>
        <div className="admin-health__summary">
          <span className="admin-health__pill admin-health__pill--green">
            {greenCount} healthy
          </span>
          <span className="admin-health__pill admin-health__pill--yellow">
            {yellowCount} attention
          </span>
          <span className="admin-health__pill admin-health__pill--red">
            {redCount} action needed
          </span>
        </div>
      </div>
      <div className="admin-health__grid">
        {clients.map((client) => (
          <Link
            key={client.id}
            className="admin-health__card"
            href={`/admin/clients/${client.id}`}
          >
            <div className="admin-health__card-header">
              <span className="admin-health__avatar">{client.initials}</span>
              <span
                className={`admin-health__dot admin-health__dot--${client.health}`}
                title={healthLabel(client.health)}
              />
            </div>
            <strong className="admin-health__name">
              {client.businessName}
            </strong>
            <span className="admin-health__reason">{client.healthReason}</span>
            <div className="admin-health__meta">
              <span>{client.lastPublished}</span>
              <ArrowUpRight size={12} />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
