export type TableExportColumn<T> = {
  key: string;
  label: string;
  getValue: (row: T) => unknown;
};

function exportValue(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  return JSON.stringify(value) ?? String(value);
}

function csvCell(value: unknown) {
  const normalized = exportValue(value);
  const text = String(normalized ?? "");
  const safeText = typeof normalized === "string" && /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function createTableCsv<T>(rows: readonly T[], columns: readonly TableExportColumn<T>[]) {
  const header = columns.map((column) => csvCell(column.label)).join(",");
  const body = rows.map((row) => columns.map((column) => csvCell(column.getValue(row))).join(","));
  return `\uFEFF${[header, ...body].join("\r\n")}`;
}

export function createTableJson<T>(rows: readonly T[], columns: readonly TableExportColumn<T>[]) {
  return JSON.stringify(
    rows.map((row) => Object.fromEntries(columns.map((column) => [column.key, exportValue(column.getValue(row))]))),
    null,
    2,
  );
}
