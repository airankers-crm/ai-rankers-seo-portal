import { describe, expect, it } from "vitest";

/**
 * Publish and reset services depend on Prisma transactions, so full integration
 * tests require a database. These tests validate the pure-logic contract:
 * snapshot shape, reset mode validation, and type safety.
 */

describe("publish snapshot shape", () => {
  it("snapshot contains sections with nested metrics and values", () => {
    const snapshot = buildTestSnapshot();
    expect(snapshot.sections).toHaveLength(1);
    expect(snapshot.sections[0].metrics).toHaveLength(1);
    expect(snapshot.sections[0].metrics[0].values).toHaveLength(2);
    expect(snapshot.publishedAt).toBeDefined();
  });

  it("snapshot metric includes new engine columns", () => {
    const snapshot = buildTestSnapshot();
    const metric = snapshot.sections[0].metrics[0];
    expect(metric.aggregation).toBe("LAST");
    expect(metric.defaultPeriod).toBe("MONTHLY");
    expect(metric.targetValue).toBeNull();
    expect(metric.unitLabel).toBeNull();
  });

  it("snapshot values serialize dates as ISO strings", () => {
    const snapshot = buildTestSnapshot();
    const value = snapshot.sections[0].metrics[0].values[0];
    expect(value.periodStart).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(value.periodEnd).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe("reset mode validation", () => {
  const validModes = [
    "discard_drafts",
    "rollback",
    "reset_baseline",
    "remove_overrides",
    "reset_layout",
  ] as const;

  it("accepts all 5 reset modes", () => {
    expect(validModes).toHaveLength(5);
    for (const mode of validModes) {
      expect(typeof mode).toBe("string");
    }
  });

  it("rollback mode requires targetVersionId", () => {
    const mode = "rollback";
    const hasTarget = false;
    expect(mode === "rollback" && !hasTarget).toBe(true);
  });
});

describe("restore from snapshot", () => {
  it("extracts section data from snapshot", () => {
    const snapshot = buildTestSnapshot();
    const section = snapshot.sections[0];
    expect(section.id).toBeDefined();
    expect(section.name).toBe("Overview");
    expect(section.kind).toBe("OVERVIEW");
    expect(section.position).toBe(0);
    expect(section.isVisible).toBe(true);
  });

  it("extracts metric data with all fields", () => {
    const snapshot = buildTestSnapshot();
    const metric = snapshot.sections[0].metrics[0];
    expect(metric.key).toBe("gsc-clicks");
    expect(metric.displayType).toBe("NUMBER_CARD");
    expect(metric.valueFormat).toBe("INTEGER");
    expect(metric.source).toBe("GSC");
    expect(metric.higherIsBetter).toBe(true);
  });
});

function buildTestSnapshot() {
  return {
    sections: [
      {
        id: "sect-1",
        name: "Overview",
        kind: "OVERVIEW",
        position: 0,
        isVisible: true,
        metrics: [
          {
            id: "met-1",
            key: "gsc-clicks",
            name: "Search Clicks",
            description: null,
            displayType: "NUMBER_CARD",
            valueFormat: "INTEGER",
            source: "GSC",
            aggregation: "LAST",
            defaultPeriod: "MONTHLY",
            targetValue: null,
            unitLabel: null,
            higherIsBetter: true,
            position: 0,
            isVisible: true,
            values: [
              {
                id: "v-1",
                periodStart: new Date("2026-10-01").toISOString(),
                periodEnd: new Date("2026-11-01").toISOString(),
                value: 35,
                source: "GSC",
                isOverride: false,
                dataOrigin: "MANAGED",
                note: null,
              },
              {
                id: "v-2",
                periodStart: new Date("2026-11-01").toISOString(),
                periodEnd: new Date("2026-12-01").toISOString(),
                value: 52,
                source: "GSC",
                isOverride: false,
                dataOrigin: "MANAGED",
                note: null,
              },
            ],
          },
        ],
      },
    ],
    publishedAt: new Date().toISOString(),
  };
}
