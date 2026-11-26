import { describe, expect, it } from "vitest";
import { resolveValue, resolveTimeline } from "@ai-rankers/core";
import type { MetricValueRow } from "@ai-rankers/core";

function row(
  overrides: Partial<MetricValueRow> & { value: number },
): MetricValueRow {
  return {
    id: `row-${Math.random().toString(36).slice(2, 8)}`,
    source: "MANUAL",
    isOverride: false,
    periodStart: new Date("2026-10-01"),
    periodEnd: new Date("2026-11-01"),
    note: null,
    ...overrides,
  };
}

describe("resolveValue", () => {
  it("returns null for empty candidates", () => {
    expect(resolveValue([])).toBeNull();
  });

  it("returns a manual value when it is the only candidate", () => {
    const result = resolveValue([row({ value: 35 })]);
    expect(result).not.toBeNull();
    expect(result!.value).toBe(35);
    expect(result!.sourceLabel).toBe("Updated by team");
  });

  it("picks override over manual", () => {
    const result = resolveValue([
      row({ value: 100, source: "MANUAL" }),
      row({ value: 200, source: "MANUAL", isOverride: true }),
    ]);
    expect(result!.value).toBe(200);
    expect(result!.isOverride).toBe(true);
    expect(result!.sourceLabel).toBe("Override by team");
  });

  it("picks manual over synced", () => {
    const result = resolveValue([
      row({ value: 500, source: "GSC" }),
      row({ value: 35, source: "MANUAL" }),
    ]);
    expect(result!.value).toBe(35);
    expect(result!.source).toBe("MANUAL");
  });

  it("picks override over synced (skipping manual priority)", () => {
    const result = resolveValue([
      row({ value: 500, source: "GA4" }),
      row({ value: 999, source: "GA4", isOverride: true }),
    ]);
    expect(result!.value).toBe(999);
  });

  it("returns synced value with correct source label", () => {
    const result = resolveValue([row({ value: 42, source: "GSC" })]);
    expect(result!.sourceLabel).toBe("Synced · Google Search Console");
  });

  it("labels GBP source correctly", () => {
    const result = resolveValue([row({ value: 10, source: "GBP" })]);
    expect(result!.sourceLabel).toBe("Synced · Google Business Profile");
  });
});

describe("resolveTimeline", () => {
  it("resolves multiple periods independently", () => {
    const oct = new Date("2026-10-01");
    const octEnd = new Date("2026-11-01");
    const nov = new Date("2026-11-01");
    const novEnd = new Date("2026-12-01");

    const rows: MetricValueRow[] = [
      row({ value: 35, periodStart: oct, periodEnd: octEnd }),
      row({ value: 52, periodStart: nov, periodEnd: novEnd }),
    ];

    const timeline = resolveTimeline(rows);
    expect(timeline.size).toBe(2);
  });

  it("resolves override within a period that also has synced", () => {
    const start = new Date("2026-10-01");
    const end = new Date("2026-11-01");

    const rows: MetricValueRow[] = [
      row({ value: 500, source: "GSC", periodStart: start, periodEnd: end }),
      row({
        value: 600,
        source: "GSC",
        isOverride: true,
        periodStart: start,
        periodEnd: end,
      }),
    ];

    const timeline = resolveTimeline(rows);
    expect(timeline.size).toBe(1);
    const resolved = [...timeline.values()][0];
    expect(resolved.value).toBe(600);
    expect(resolved.isOverride).toBe(true);
  });
});
