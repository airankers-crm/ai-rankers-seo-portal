/**
 * §8.1 Effective value resolution — picks the winning value for a metric
 * in a given period from a list of candidate rows.
 *
 * Priority: override > manual > synced > no data.
 */

export type MetricValueRow = {
  id: string;
  value: number;
  source: "MANUAL" | "GSC" | "GA4" | "GBP" | "DATAFORSEO";
  isOverride: boolean;
  periodStart: Date;
  periodEnd: Date;
  note: string | null;
};

export type ResolvedValue = {
  value: number;
  source: MetricValueRow["source"];
  isOverride: boolean;
  sourceLabel: string;
  row: MetricValueRow;
};

const SOURCE_LABELS: Record<MetricValueRow["source"], string> = {
  MANUAL: "Updated by team",
  GSC: "Synced · Google Search Console",
  GA4: "Synced · Google Analytics",
  GBP: "Synced · Google Business Profile",
  DATAFORSEO: "Synced · DataForSEO",
};

function sourcePriority(row: MetricValueRow): number {
  if (row.isOverride) return 3;
  if (row.source === "MANUAL") return 2;
  return 1;
}

export function resolveValue(
  candidates: MetricValueRow[],
): ResolvedValue | null {
  if (candidates.length === 0) return null;

  const winner = candidates.reduce((best, row) =>
    sourcePriority(row) > sourcePriority(best) ? row : best,
  );

  return {
    value: winner.value,
    source: winner.source,
    isOverride: winner.isOverride,
    sourceLabel: winner.isOverride
      ? "Override by team"
      : SOURCE_LABELS[winner.source],
    row: winner,
  };
}

export function resolveTimeline(
  rows: MetricValueRow[],
): Map<string, ResolvedValue> {
  const byPeriod = new Map<string, MetricValueRow[]>();
  for (const row of rows) {
    const key = `${row.periodStart.getTime()}_${row.periodEnd.getTime()}`;
    const group = byPeriod.get(key);
    if (group) {
      group.push(row);
    } else {
      byPeriod.set(key, [row]);
    }
  }

  const resolved = new Map<string, ResolvedValue>();
  for (const [key, group] of byPeriod) {
    const result = resolveValue(group);
    if (result) resolved.set(key, result);
  }
  return resolved;
}
