"use client";

import { ArrowDown, ArrowUp, Minus, TrendingUp, MousePointerClick, ListOrdered, Clock } from "lucide-react";
import type { DemoMetric } from "@ai-rankers/core";

type HeroStat = {
  label: string;
  value: string;
  change: number | null;
  icon: React.ReactNode;
  tone: "purple" | "teal" | "orange" | "slate";
};

function formatHeroValue(metric: DemoMetric | undefined): string {
  if (!metric || !metric.history.length) return "—";
  if (metric.id === "gsc-ctr") return `${metric.value.toFixed(1)}%`;
  if (metric.id === "gsc-position") return metric.value.toFixed(1);
  if (metric.value >= 10_000) return `${(metric.value / 1000).toFixed(1)}K`;
  return metric.value.toLocaleString();
}

function computeChange(metric: DemoMetric | undefined): number | null {
  if (!metric || metric.history.length < 2) return null;
  const current = metric.history[metric.history.length - 1].value;
  const previous = metric.history[metric.history.length - 2].value;
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export function PortalHeroStats({
  organicTraffic,
  searchClicks,
  topTen,
  lastUpdated,
}: {
  organicTraffic?: DemoMetric;
  searchClicks?: DemoMetric;
  topTen?: DemoMetric;
  lastUpdated?: string;
}) {
  const stats: HeroStat[] = [
    {
      label: "Organic traffic",
      value: formatHeroValue(organicTraffic),
      change: computeChange(organicTraffic),
      icon: <TrendingUp size={20} />,
      tone: "purple",
    },
    {
      label: "Search clicks",
      value: formatHeroValue(searchClicks),
      change: computeChange(searchClicks),
      icon: <MousePointerClick size={20} />,
      tone: "teal",
    },
    {
      label: "Top 10 keywords",
      value: formatHeroValue(topTen),
      change: computeChange(topTen),
      icon: <ListOrdered size={20} />,
      tone: "orange",
    },
    {
      label: "Last synced",
      value: lastUpdated || "Not synced",
      change: null,
      icon: <Clock size={20} />,
      tone: "slate",
    },
  ];

  return (
    <section className="hero-stats" aria-label="Key performance highlights">
      {stats.map((stat) => (
        <article key={stat.label} className={`hero-stat hero-stat--${stat.tone}`}>
          <div className="hero-stat__icon">{stat.icon}</div>
          <div className="hero-stat__content">
            <span className="hero-stat__label">{stat.label}</span>
            <strong className="hero-stat__value">{stat.value}</strong>
            {stat.change !== null && (
              <span
                className={`hero-stat__change ${
                  stat.change > 0.5
                    ? "hero-stat__change--up"
                    : stat.change < -0.5
                      ? "hero-stat__change--down"
                      : "hero-stat__change--flat"
                }`}
              >
                {stat.change > 0.5 ? (
                  <ArrowUp size={12} />
                ) : stat.change < -0.5 ? (
                  <ArrowDown size={12} />
                ) : (
                  <Minus size={12} />
                )}
                {Math.abs(stat.change).toFixed(1)}% vs prior period
              </span>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
