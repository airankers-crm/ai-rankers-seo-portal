"use client";

import { useState } from "react";
import { Target, Flag, CheckCircle2, Pause, Archive, Play, Sparkles, ChevronDown, ChevronUp } from "lucide-react";

type GoalRow = {
  id: string;
  name: string;
  description: string | null;
  clientName: string;
  clientId: string;
  metricName: string | null;
  target: string;
  condition: string;
  startDate: string;
  endDate: string;
  status: string;
  current: number | null;
  valueFormat: string | null;
  annotations: { id: string; title: string; body: string | null; happenedAt: string }[];
};

type StatusFilter = "ALL" | "ACTIVE" | "ACHIEVED" | "PAUSED" | "ARCHIVED";

const conditionLabels: Record<string, string> = { GREATER_THAN_OR_EQUAL: "≥", LESS_THAN_OR_EQUAL: "≤", EQUALS: "=" };
const statusConfig: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "progress" },
  ACHIEVED: { label: "Achieved", className: "complete" },
  PAUSED: { label: "Paused", className: "muted" },
  ARCHIVED: { label: "Archived", className: "neutral" },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
}

function goalProgress(goal: GoalRow): number {
  const target = Number(goal.target);
  if (goal.current === null || target === 0) return 0;
  if (goal.condition === "LESS_THAN_OR_EQUAL") return goal.current <= target ? 100 : Math.max(0, Math.min(100, (target / goal.current) * 100));
  if (goal.condition === "EQUALS") return goal.current === target ? 100 : Math.max(0, Math.min(99, (goal.current / target) * 100));
  return Math.max(0, Math.min(100, (goal.current / target) * 100));
}

function formatValue(value: number | null, format: string | null) {
  if (value === null) return "—";
  if (format === "PERCENT") return `${value.toFixed(1)}%`;
  if (format === "CURRENCY") return `$${value.toLocaleString()}`;
  return value.toLocaleString();
}

export function AdminGoalsManagement({ goals: initialGoals }: { goals: GoalRow[] }) {
  const [goals, setGoals] = useState(initialGoals);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = filter === "ALL" ? goals : goals.filter((g) => g.status === filter);
  const counts = {
    ALL: goals.length,
    ACTIVE: goals.filter((g) => g.status === "ACTIVE").length,
    ACHIEVED: goals.filter((g) => g.status === "ACHIEVED").length,
    PAUSED: goals.filter((g) => g.status === "PAUSED").length,
    ARCHIVED: goals.filter((g) => g.status === "ARCHIVED").length,
  };

  async function updateStatus(goalId: string, newStatus: string) {
    setUpdatingId(goalId);
    const response = await fetch(`/api/admin/goals/${goalId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (response.ok) {
      setGoals((current) => current.map((g) => g.id === goalId ? { ...g, status: newStatus } : g));
    }
    setUpdatingId(null);
  }

  return (
    <div className="admin-goals-page">
      <div className="admin-goals-summary">
        <div className="admin-goals-stat">
          <span className="admin-goals-stat-value">{counts.ALL}</span>
          <span className="admin-goals-stat-label">Total goals</span>
        </div>
        <div className="admin-goals-stat">
          <span className="admin-goals-stat-value admin-goals-stat-active">{counts.ACTIVE}</span>
          <span className="admin-goals-stat-label">Active</span>
        </div>
        <div className="admin-goals-stat">
          <span className="admin-goals-stat-value admin-goals-stat-achieved">{counts.ACHIEVED}</span>
          <span className="admin-goals-stat-label">Achieved</span>
        </div>
        <div className="admin-goals-stat">
          <span className="admin-goals-stat-value admin-goals-stat-paused">{counts.PAUSED}</span>
          <span className="admin-goals-stat-label">Paused</span>
        </div>
      </div>

      <div className="admin-goals-filters">
        {(["ALL", "ACTIVE", "ACHIEVED", "PAUSED", "ARCHIVED"] as StatusFilter[]).map((s) => (
          <button key={s} className={`admin-goals-filter-btn${filter === s ? " active" : ""}`} onClick={() => setFilter(s)}>
            {s === "ALL" ? "All" : statusConfig[s].label} <span className="admin-goals-filter-count">{counts[s]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="goal-empty" style={{ padding: "24px 0" }}>
          <Flag size={17} />
          <div>
            <strong>No {filter === "ALL" ? "" : filter.toLowerCase() + " "}goals found</strong>
            <p>Goals are created within individual client workspaces.</p>
          </div>
        </div>
      ) : (
        <div className="admin-goals-list">
          {filtered.map((goal) => {
            const progress = goalProgress(goal);
            const config = statusConfig[goal.status] ?? statusConfig.ACTIVE;
            const isExpanded = expandedId === goal.id;
            const isUpdating = updatingId === goal.id;

            return (
              <div key={goal.id} className={`admin-goal-card${isExpanded ? " expanded" : ""}`}>
                <div className="admin-goal-card-main" onClick={() => setExpandedId(isExpanded ? null : goal.id)} role="button" tabIndex={0} aria-expanded={isExpanded}>
                  <div className="admin-goal-card-left">
                    <div className="goal-icon"><Target size={15} /></div>
                    <div className="admin-goal-card-info">
                      <strong>{goal.name}</strong>
                      <span className="admin-goal-card-client">{goal.clientName}</span>
                    </div>
                  </div>
                  <div className="admin-goal-card-metrics">
                    <div className="admin-goal-card-metric">
                      <span className="admin-goal-card-metric-label">Metric</span>
                      <span>{goal.metricName ?? "Manual"}</span>
                    </div>
                    <div className="admin-goal-card-metric">
                      <span className="admin-goal-card-metric-label">Target</span>
                      <span>{conditionLabels[goal.condition] ?? ""} {goal.target}</span>
                    </div>
                    <div className="admin-goal-card-metric">
                      <span className="admin-goal-card-metric-label">Current</span>
                      <span>{formatValue(goal.current, goal.valueFormat)}</span>
                    </div>
                    <div className="admin-goal-card-metric">
                      <span className="admin-goal-card-metric-label">Progress</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                  </div>
                  <div className="admin-goal-card-right">
                    <span className={`status ${config.className}`}>{config.label}</span>
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="admin-goal-card-detail">
                    <div className="admin-goal-card-progress-row">
                      <div className="goal-progress-track" style={{ flex: 1 }}>
                        <div className={`goal-progress-fill ${config.className}`} style={{ width: `${Math.max(progress, goal.current === null ? 0 : 3)}%` }} />
                      </div>
                    </div>

                    {goal.description && <p className="admin-goal-card-description">{goal.description}</p>}

                    <div className="admin-goal-card-meta">
                      <span>Timeline: {formatShortDate(goal.startDate)} – {formatDate(goal.endDate)}</span>
                    </div>

                    <div className="admin-goal-card-actions">
                      {goal.status !== "ACTIVE" && (
                        <button className="button small" disabled={isUpdating} onClick={() => updateStatus(goal.id, "ACTIVE")}>
                          <Play size={12} /> Activate
                        </button>
                      )}
                      {goal.status !== "ACHIEVED" && (
                        <button className="button small" disabled={isUpdating} onClick={() => updateStatus(goal.id, "ACHIEVED")}>
                          <CheckCircle2 size={12} /> Mark achieved
                        </button>
                      )}
                      {goal.status !== "PAUSED" && (
                        <button className="button small" disabled={isUpdating} onClick={() => updateStatus(goal.id, "PAUSED")}>
                          <Pause size={12} /> Pause
                        </button>
                      )}
                      {goal.status !== "ARCHIVED" && (
                        <button className="button small" disabled={isUpdating} onClick={() => updateStatus(goal.id, "ARCHIVED")}>
                          <Archive size={12} /> Archive
                        </button>
                      )}
                    </div>

                    {goal.annotations.length > 0 && (
                      <div className="goal-achievements">
                        <div className="goal-achievements-heading">
                          <Sparkles size={13} /><span>Milestones</span>
                        </div>
                        {goal.annotations.map((a) => (
                          <div className="goal-achievement" key={a.id}>
                            <CheckCircle2 size={14} />
                            <div>
                              <strong>{a.title}</strong>
                              {a.body && <p>{a.body}</p>}
                              <small>{formatDate(a.happenedAt)}</small>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
