import { describe, expect, it } from "vitest";
import { createTableCsv, createTableJson, type TableExportColumn } from "../lib/table-export";

type Row = { name: string; value: string; count: number | null };
const columns: TableExportColumn<Row>[] = [
  { key: "name", label: "Name", getValue: (row) => row.name },
  { key: "value", label: "Value", getValue: (row) => row.value },
  { key: "count", label: "Count", getValue: (row) => row.count },
];

describe("table export formatting", () => {
  it("quotes CSV fields, neutralizes formulas, and preserves negative numbers", () => {
    const csv = createTableCsv([{ name: 'Acme, "West"', value: "=2+2", count: null }], columns);
    expect(csv).toContain('"Acme, ""West"""');
    expect(csv).toContain("\"'=2+2\"");
    expect(csv).toContain('""');
    expect(createTableCsv([{ name: "Acme", value: "published", count: -2 }], columns)).toContain('"-2"');
  });

  it("exports every supplied row as keyed JSON while preserving types", () => {
    const json = createTableJson([
      { name: "Acme", value: "published", count: 4 },
      { name: "North", value: "draft", count: null },
    ], columns);
    expect(JSON.parse(json)).toEqual([
      { name: "Acme", value: "published", count: 4 },
      { name: "North", value: "draft", count: null },
    ]);
  });
});
