/**
 * §8.2 Aggregation — combines resolved values across a date range.
 * §8.3 Change calculation — computes change% between current and previous periods.
 */

import type { ResolvedValue } from "./resolve";

export type Aggregation = "SUM" | "AVG" | "LAST" | "MAX" | "MIN";

export type AggregatedResult = {
  value: number;
  count: number;
};

export function aggregate(
  values: ResolvedValue[],
  method: Aggregation,
): AggregatedResult | null {
  if (values.length === 0) return null;

  const nums = values.map((v) => v.value);

  switch (method) {
    case "SUM":
      return { value: nums.reduce((a, b) => a + b, 0), count: nums.length };
    case "AVG":
      return {
        value: nums.reduce((a, b) => a + b, 0) / nums.length,
        count: nums.length,
      };
    case "LAST": {
      const sorted = [...values].sort(
        (a, b) =>
          a.row.periodStart.getTime() - b.row.periodStart.getTime(),
      );
      return { value: sorted[sorted.length - 1].value, count: nums.length };
    }
    case "MAX":
      return { value: Math.max(...nums), count: nums.length };
    case "MIN":
      return { value: Math.min(...nums), count: nums.length };
  }
}

export type DerivedRatioConfig = {
  numeratorValues: ResolvedValue[];
  denominatorValues: ResolvedValue[];
};

export function aggregateDerivedRatio(
  config: DerivedRatioConfig,
): AggregatedResult | null {
  const numSum = config.numeratorValues.reduce((a, v) => a + v.value, 0);
  const denSum = config.denominatorValues.reduce((a, v) => a + v.value, 0);
  if (denSum === 0) return null;
  return {
    value: numSum / denSum,
    count: Math.min(
      config.numeratorValues.length,
      config.denominatorValues.length,
    ),
  };
}

export type ChangeResult =
  | { kind: "change"; percent: number; direction: "up" | "down" | "flat" }
  | { kind: "new" }
  | { kind: "no_data" };

export function calculateChange(
  current: number | null,
  previous: number | null,
): ChangeResult {
  if (current == null) return { kind: "no_data" };
  if (previous == null || previous === 0) return { kind: "new" };

  const percent = ((current - previous) / Math.abs(previous)) * 100;
  const direction =
    percent > 0.05 ? "up" : percent < -0.05 ? "down" : "flat";
  return { kind: "change", percent, direction };
}

export function formatChange(result: ChangeResult): string {
  if (result.kind === "no_data") return "";
  if (result.kind === "new") return "New";
  const prefix = result.percent >= 0 ? "+" : "";
  return `${prefix}${result.percent.toFixed(1)}%`;
}

export function changeColor(
  result: ChangeResult,
  higherIsBetter: boolean,
): "positive" | "negative" | "neutral" {
  if (result.kind !== "change") return "neutral";
  if (result.direction === "flat") return "neutral";
  const isGood = result.direction === "up" ? higherIsBetter : !higherIsBetter;
  return isGood ? "positive" : "negative";
}

export function filterByRange(
  values: ResolvedValue[],
  rangeStart: Date,
  rangeEnd: Date,
): ResolvedValue[] {
  return values.filter(
    (v) => v.row.periodStart < rangeEnd && v.row.periodEnd > rangeStart,
  );
}
