import { describe, expect, it } from "vitest";
import {
  aggregate,
  aggregateDerivedRatio,
  calculateChange,
  formatChange,
  changeColor,
  filterByRange,
} from "@ai-rankers/core";
import type { ResolvedValue, MetricValueRow } from "@ai-rankers/core";

function resolved(value: number, periodStart: string): ResolvedValue {
  const start = new Date(periodStart);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);
  const r: MetricValueRow = {
    id: `r-${value}`,
    value,
    source: "MANUAL",
    isOverride: false,
    periodStart: start,
    periodEnd: end,
    note: null,
  };
  return { value, source: "MANUAL", isOverride: false, sourceLabel: "", row: r };
}

describe("aggregate", () => {
  const vals = [
    resolved(10, "2026-08-01"),
    resolved(20, "2026-09-01"),
    resolved(30, "2026-10-01"),
  ];

  it("returns null for empty input", () => {
    expect(aggregate([], "SUM")).toBeNull();
  });

  it("SUM adds all values", () => {
    expect(aggregate(vals, "SUM")!.value).toBe(60);
  });

  it("AVG averages values", () => {
    expect(aggregate(vals, "AVG")!.value).toBeCloseTo(20);
  });

  it("LAST returns the latest period value", () => {
    expect(aggregate(vals, "LAST")!.value).toBe(30);
  });

  it("MAX returns the highest", () => {
    expect(aggregate(vals, "MAX")!.value).toBe(30);
  });

  it("MIN returns the lowest", () => {
    expect(aggregate(vals, "MIN")!.value).toBe(10);
  });

  it("tracks count", () => {
    expect(aggregate(vals, "SUM")!.count).toBe(3);
  });
});

describe("aggregateDerivedRatio (CTR)", () => {
  it("computes sum(clicks) / sum(impressions)", () => {
    const clicks = [resolved(50, "2026-10-01"), resolved(60, "2026-11-01")];
    const impressions = [
      resolved(1000, "2026-10-01"),
      resolved(1200, "2026-11-01"),
    ];
    const result = aggregateDerivedRatio({
      numeratorValues: clicks,
      denominatorValues: impressions,
    });
    expect(result).not.toBeNull();
    expect(result!.value).toBeCloseTo(0.05);
  });

  it("returns null when denominator is zero", () => {
    const result = aggregateDerivedRatio({
      numeratorValues: [resolved(50, "2026-10-01")],
      denominatorValues: [resolved(0, "2026-10-01")],
    });
    expect(result).toBeNull();
  });
});

describe("calculateChange (§8.3)", () => {
  it("computes correct percentage", () => {
    const result = calculateChange(52, 35);
    expect(result.kind).toBe("change");
    if (result.kind === "change") {
      expect(result.percent).toBeCloseTo(48.57, 1);
      expect(result.direction).toBe("up");
    }
  });

  it("returns 'new' when previous is 0", () => {
    expect(calculateChange(52, 0)).toEqual({ kind: "new" });
  });

  it("returns 'new' when previous is null", () => {
    expect(calculateChange(52, null)).toEqual({ kind: "new" });
  });

  it("returns 'no_data' when current is null", () => {
    expect(calculateChange(null, 35)).toEqual({ kind: "no_data" });
  });

  it("detects decrease", () => {
    const result = calculateChange(20, 40);
    expect(result.kind).toBe("change");
    if (result.kind === "change") {
      expect(result.percent).toBeCloseTo(-50);
      expect(result.direction).toBe("down");
    }
  });

  it("detects flat (< 0.05% threshold)", () => {
    const result = calculateChange(100, 100);
    expect(result.kind).toBe("change");
    if (result.kind === "change") {
      expect(result.direction).toBe("flat");
    }
  });
});

describe("formatChange", () => {
  it("formats positive change", () => {
    expect(formatChange({ kind: "change", percent: 48.6, direction: "up" })).toBe(
      "+48.6%",
    );
  });

  it("formats negative change", () => {
    expect(
      formatChange({ kind: "change", percent: -12.2, direction: "down" }),
    ).toBe("-12.2%");
  });

  it("formats 'New'", () => {
    expect(formatChange({ kind: "new" })).toBe("New");
  });

  it("formats 'no_data' as empty", () => {
    expect(formatChange({ kind: "no_data" })).toBe("");
  });
});

describe("changeColor", () => {
  it("up + higherIsBetter = positive", () => {
    expect(
      changeColor({ kind: "change", percent: 10, direction: "up" }, true),
    ).toBe("positive");
  });

  it("down + higherIsBetter = negative", () => {
    expect(
      changeColor({ kind: "change", percent: -10, direction: "down" }, true),
    ).toBe("negative");
  });

  it("down + NOT higherIsBetter (avg position) = positive", () => {
    expect(
      changeColor({ kind: "change", percent: -10, direction: "down" }, false),
    ).toBe("positive");
  });

  it("up + NOT higherIsBetter = negative", () => {
    expect(
      changeColor({ kind: "change", percent: 10, direction: "up" }, false),
    ).toBe("negative");
  });

  it("flat = neutral regardless", () => {
    expect(
      changeColor({ kind: "change", percent: 0, direction: "flat" }, true),
    ).toBe("neutral");
  });

  it("'new' = neutral", () => {
    expect(changeColor({ kind: "new" }, true)).toBe("neutral");
  });
});

describe("filterByRange", () => {
  const vals = [
    resolved(10, "2026-08-01"),
    resolved(20, "2026-09-01"),
    resolved(30, "2026-10-01"),
  ];

  it("includes overlapping periods", () => {
    const filtered = filterByRange(
      vals,
      new Date("2026-09-01"),
      new Date("2026-11-01"),
    );
    expect(filtered).toHaveLength(2);
    expect(filtered[0].value).toBe(20);
    expect(filtered[1].value).toBe(30);
  });

  it("excludes periods outside range", () => {
    const filtered = filterByRange(
      vals,
      new Date("2026-12-01"),
      new Date("2027-01-01"),
    );
    expect(filtered).toHaveLength(0);
  });
});
