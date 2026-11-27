"use client";

import { ArrowLeftRight } from "lucide-react";
import { useCallback } from "react";

export type ComparisonPeriod =
  | "none"
  | "previous_period"
  | "previous_month"
  | "same_month_last_year";

type ComparisonPeriodOption = {
  value: ComparisonPeriod;
  label: string;
  shortLabel: string;
};

const options: ComparisonPeriodOption[] = [
  { value: "none", label: "No comparison", shortLabel: "No comparison" },
  {
    value: "previous_period",
    label: "vs. previous period",
    shortLabel: "vs. prev period",
  },
  {
    value: "previous_month",
    label: "vs. last month",
    shortLabel: "vs. last month",
  },
  {
    value: "same_month_last_year",
    label: "vs. same month last year",
    shortLabel: "vs. last year",
  },
];

type ComparisonPeriodSelectorProps = {
  value: ComparisonPeriod;
  onChange: (period: ComparisonPeriod) => void;
};

export function ComparisonPeriodSelector({
  value,
  onChange,
}: ComparisonPeriodSelectorProps) {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onChange(e.target.value as ComparisonPeriod);
    },
    [onChange],
  );

  return (
    <div className="comparison-selector">
      <ArrowLeftRight size={14} className="comparison-selector__icon" />
      <select
        className="comparison-selector__select"
        value={value}
        onChange={handleChange}
        aria-label="Comparison period"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function getComparisonLabel(period: ComparisonPeriod): string {
  return options.find((o) => o.value === period)?.shortLabel ?? "";
}

export function computeComparisonValue(
  currentValue: number,
  previousValue: number,
): { delta: number; deltaPercent: number; direction: "up" | "down" | "flat" } {
  const delta = currentValue - previousValue;
  const deltaPercent =
    previousValue === 0
      ? currentValue > 0
        ? 100
        : 0
      : (delta / previousValue) * 100;

  return {
    delta,
    deltaPercent,
    direction:
      deltaPercent > 0.5 ? "up" : deltaPercent < -0.5 ? "down" : "flat",
  };
}
