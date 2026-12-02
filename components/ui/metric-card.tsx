"use client";

import { memo } from "react";
import { TrendingUp } from "lucide-react";
import type { ChangeResult, ResolvedValue } from "@ai-rankers/core";
import { calculateChange } from "@ai-rankers/core";
import { ChangeBadge } from "./change-badge";
import { Sparkline } from "./sparkline";

export type MetricCardProps = {
  name: string;
  currentValue: number | null;
  previousValue: number | null;
  valueFormat: "INTEGER" | "DECIMAL" | "PERCENT" | "CURRENCY" | "DURATION_SECONDS" | "RANK";
  unitLabel?: string | null;
  higherIsBetter?: boolean;
  targetValue?: number | null;
  sourceLabel?: string;
  history?: ResolvedValue[];
  isDraft?: boolean;
  icon?: React.ReactNode;
};

function formatValue(
  value: number | null,
  format: MetricCardProps["valueFormat"],
  unitLabel?: string | null,
): string {
  if (value == null) return "—";

  let formatted: string;
  switch (format) {
    case "INTEGER":
      formatted = Math.round(value).toLocaleString();
      break;
    case "DECIMAL":
      formatted = value.toLocaleString(undefined, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2,
      });
      break;
    case "PERCENT":
      formatted = `${value.toFixed(1)}%`;
      break;
    case "CURRENCY":
      formatted = `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      break;
    case "DURATION_SECONDS": {
      const mins = Math.floor(value / 60);
      const secs = Math.round(value % 60);
      formatted = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
      break;
    }
    case "RANK":
      formatted = `#${Math.round(value)}`;
      break;
    default:
      formatted = value.toLocaleString();
  }

  if (unitLabel) formatted += ` ${unitLabel}`;
  return formatted;
}

export const MetricCard = memo(function MetricCard({
  name,
  currentValue,
  previousValue,
  valueFormat,
  unitLabel,
  higherIsBetter = true,
  targetValue,
  sourceLabel,
  history,
  isDraft = false,
  icon,
}: MetricCardProps) {
  const change: ChangeResult = calculateChange(currentValue, previousValue);
  const sparkData = history?.map((v) => ({ value: v.value })) ?? [];

  const progressPct =
    targetValue != null && targetValue > 0 && currentValue != null
      ? Math.min(100, Math.max(0, (currentValue / targetValue) * 100))
      : null;

  return (
    <article className={`card metric-card-v2${isDraft ? " metric-card-v2--draft" : ""}`}>
      <div className="metric-card-v2__header">
        <span className="metric-card-v2__name">
          {icon && <span className="metric-card-v2__icon">{icon}</span>}
          {name}
        </span>
        {isDraft && <span className="metric-card-v2__draft-tag">Draft</span>}
      </div>

      <div className="metric-card-v2__body">
        <strong className="metric-card-v2__value">
          {formatValue(currentValue, valueFormat, unitLabel)}
        </strong>
        {sparkData.length >= 2 && (
          <Sparkline data={sparkData} />
        )}
      </div>

      <div className="metric-card-v2__footer">
        <ChangeBadge result={change} higherIsBetter={higherIsBetter} />
        {sourceLabel && (
          <span className="metric-card-v2__source">{sourceLabel}</span>
        )}
      </div>

      {progressPct != null && (
        <div className="metric-card-v2__progress">
          <div className="metric-card-v2__progress-bar">
            <div
              className="metric-card-v2__progress-fill"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="metric-card-v2__progress-label">
            {formatValue(currentValue, valueFormat)} / {formatValue(targetValue ?? null, valueFormat)} target
          </span>
        </div>
      )}
    </article>
  );
});
