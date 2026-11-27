"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";

export type DataTableColumn<T extends Record<string, unknown>> = {
  key: keyof T & string;
  label: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  align?: "left" | "center" | "right";
  width?: string;
};

type SortDirection = "asc" | "desc";

type DataTableProps<T extends Record<string, unknown>> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: keyof T & string;
  pageSize?: number;
  pageSizeOptions?: number[];
  selectable?: boolean;
  onBulkAction?: (action: string, selectedIds: string[]) => void;
  bulkActions?: Array<{ key: string; label: string; icon?: typeof Download; tone?: string }>;
  emptyTitle?: string;
  emptyDescription?: string;
  stickyHeader?: boolean;
  compact?: boolean;
  className?: string;
};

function compareValues(a: unknown, b: unknown, dir: SortDirection): number {
  const aVal = a ?? "";
  const bVal = b ?? "";
  if (typeof aVal === "number" && typeof bVal === "number") {
    return dir === "asc" ? aVal - bVal : bVal - aVal;
  }
  const aStr = String(aVal).toLowerCase();
  const bStr = String(bVal).toLowerCase();
  const cmp = aStr.localeCompare(bStr);
  return dir === "asc" ? cmp : -cmp;
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 25, 50],
  selectable = false,
  onBulkAction,
  bulkActions = [],
  emptyTitle = "No records",
  emptyDescription = "There are no records to display.",
  stickyHeader = false,
  compact = false,
  className = "",
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    return [...rows].sort((a, b) => compareValues(a[sortKey], b[sortKey], sortDir));
  }, [rows, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(currentPage, totalPages - 1);
  const pagedRows = useMemo(
    () => sortedRows.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [sortedRows, safePage, pageSize],
  );

  const pageRowIds = useMemo(() => new Set(pagedRows.map((r) => String(r[rowKey]))), [pagedRows, rowKey]);
  const allPageSelected = pageRowIds.size > 0 && [...pageRowIds].every((id) => selectedIds.has(id));
  const somePageSelected = [...pageRowIds].some((id) => selectedIds.has(id));

  const handleSort = useCallback(
    (key: string) => {
      if (sortKey === key) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        setSortDir("asc");
      }
      setCurrentPage(0);
    },
    [sortKey],
  );

  const toggleRow = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAllPage = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageRowIds.forEach((id) => next.delete(id));
      } else {
        pageRowIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }, [allPageSelected, pageRowIds]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const handlePageSize = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(0);
  }, []);

  const startRow = safePage * pageSize + 1;
  const endRow = Math.min((safePage + 1) * pageSize, sortedRows.length);

  if (rows.length === 0) {
    return (
      <div className="dt-empty">
        <h3>{emptyTitle}</h3>
        <p>{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className={`dt-wrapper${compact ? " dt-compact" : ""} ${className}`.trim()}>
      {selectable && selectedIds.size > 0 && (
        <div className="dt-bulk-bar">
          <span className="dt-bulk-count">{selectedIds.size} selected</span>
          <div className="dt-bulk-actions">
            {bulkActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.key}
                  className={`button dt-bulk-btn${action.tone ? ` ${action.tone}` : ""}`}
                  type="button"
                  onClick={() => onBulkAction?.(action.key, [...selectedIds])}
                >
                  {Icon ? <Icon size={13} /> : null} {action.label}
                </button>
              );
            })}
          </div>
          <button className="dt-bulk-clear" type="button" onClick={clearSelection}>
            Clear selection
          </button>
        </div>
      )}

      <div className="dt-scroll">
        <table className={`dt-table${stickyHeader ? " dt-sticky" : ""}`}>
          <thead>
            <tr>
              {selectable && (
                <th className="dt-check-col">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    ref={(el) => { if (el) el.indeterminate = somePageSelected && !allPageSelected; }}
                    onChange={toggleAllPage}
                    aria-label="Select all rows on this page"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`dt-th${col.sortable !== false ? " dt-sortable" : ""}${col.align ? ` dt-align-${col.align}` : ""}`}
                  style={col.width ? { width: col.width } : undefined}
                  onClick={col.sortable !== false ? () => handleSort(col.key) : undefined}
                  aria-sort={sortKey === col.key ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                >
                  <span className="dt-th-inner">
                    {col.label}
                    {col.sortable !== false && (
                      <span className="dt-sort-icon">
                        {sortKey === col.key ? (
                          sortDir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                        ) : (
                          <ArrowUpDown size={12} />
                        )}
                      </span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagedRows.map((row) => {
              const id = String(row[rowKey]);
              const isSelected = selectedIds.has(id);
              return (
                <tr key={id} className={isSelected ? "dt-row-selected" : ""} data-row-id={id}>
                  {selectable && (
                    <td className="dt-check-col">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(id)}
                        aria-label={`Select row ${id}`}
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      data-label={col.label}
                      className={col.align ? `dt-align-${col.align}` : ""}
                    >
                      {col.render ? col.render(row[col.key], row) : (row[col.key] as React.ReactNode) ?? "—"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="dt-footer">
        <div className="dt-page-size">
          <label>
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => handlePageSize(Number(e.target.value))}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </label>
        </div>
        <span className="dt-range">
          {startRow}–{endRow} of {sortedRows.length}
        </span>
        <div className="dt-nav">
          <button
            className="dt-nav-btn"
            type="button"
            disabled={safePage === 0}
            onClick={() => setCurrentPage((p) => p - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="dt-page-indicator">
            {safePage + 1} / {totalPages}
          </span>
          <button
            className="dt-nav-btn"
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => setCurrentPage((p) => p + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
