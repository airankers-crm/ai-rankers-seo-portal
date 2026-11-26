"use client";

import { Bell, FileText, Sparkles, RefreshCw } from "lucide-react";
import type { DemoReport } from "@ai-rankers/core";
import type { PortalGoal } from "./goal-highlights";

type NotificationItem = {
  icon: React.ReactNode;
  text: string;
  time: string;
  tone: "blue" | "green" | "orange";
};

export function PortalNotifications({
  reports,
  goals,
  lastUpdated,
}: {
  reports: DemoReport[];
  goals: PortalGoal[];
  lastUpdated?: string;
}) {
  const items: NotificationItem[] = [];

  if (lastUpdated && lastUpdated !== "Not connected") {
    items.push({
      icon: <RefreshCw size={14} />,
      text: "Performance data synced",
      time: lastUpdated,
      tone: "blue",
    });
  }

  if (reports.length > 0) {
    items.push({
      icon: <FileText size={14} />,
      text: `New report: ${reports[0].title}`,
      time: reports[0].period,
      tone: "green",
    });
  }

  const activeGoals = goals.filter((g) => g.status === "ACTIVE");
  const achievedGoals = goals.filter((g) => g.status === "ACHIEVED");

  if (achievedGoals.length > 0) {
    items.push({
      icon: <Sparkles size={14} />,
      text: `${achievedGoals.length} goal${achievedGoals.length !== 1 ? "s" : ""} achieved`,
      time: "Current period",
      tone: "orange",
    });
  } else if (activeGoals.length > 0) {
    items.push({
      icon: <Sparkles size={14} />,
      text: `${activeGoals.length} active goal${activeGoals.length !== 1 ? "s" : ""} in progress`,
      time: "Current period",
      tone: "orange",
    });
  }

  if (items.length === 0) return null;

  return (
    <section className="portal-notifications" aria-label="Recent activity">
      <div className="portal-notifications__header">
        <Bell size={15} />
        <strong>Recent activity</strong>
      </div>
      <div className="portal-notifications__list">
        {items.map((item) => (
          <div
            key={item.text}
            className={`portal-notification portal-notification--${item.tone}`}
          >
            <span className="portal-notification__icon">{item.icon}</span>
            <span className="portal-notification__text">{item.text}</span>
            <span className="portal-notification__time">{item.time}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
