"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Download, FileJson2 } from "lucide-react";
import { createTableCsv, createTableJson, type TableExportColumn } from "../../lib/table-export";

const DEFAULT_PAGE_SIZES = [10, 25, 50];

export function useTablePagination<T>(rows: readonly T[], resetKey = "") {
  const [pageState, setPageState] = useState({ pageIndex: 0, resetKey });
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZES[0]);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageIndex = pageState.resetKey === resetKey ? pageState.pageIndex : 0;
  const safePageIndex = Math.min(pageIndex, pageCount - 1);
  const pageRows = useMemo(
    () => rows.slice(safePageIndex * pageSize, safePageIndex * pageSize + pageSize),
    [pageSize, rows, safePageIndex],
  );

  const setPageIndex = useCallback((index: number) => {
    setPageState({ pageIndex: Math.max(0, index), resetKey });
  }, [resetKey]);

  const changePageSize = useCallback((size: number) => {
    if (!DEFAULT_PAGE_SIZES.includes(size)) return;
    setPageSize(size);
    setPageState({ pageIndex: 0, resetKey });
  }, [resetKey]);

  return {
    pageRows,
    pageIndex: safePageIndex,
    pageSize,
    pageCount,
    totalRows: rows.length,
    startRow: rows.length ? safePageIndex * pageSize + 1 : 0,
    endRow: Math.min((safePageIndex + 1) * pageSize, rows.length),
    setPageIndex,
    setPageSize: changePageSize,
  };
}

type TablePaginationProps = {
  label: string;
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  totalRows: number;
  startRow: number;
  endRow: number;
  pageSizeOptions?: number[];
  setPageIndex: (index: number) => void;
  setPageSize: (size: number) => void;
};

export function TablePagination({
  label,
  pageIndex,
  pageSize,
  pageCount,
  totalRows,
  startRow,
  endRow,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  setPageIndex,
  setPageSize,
}: TablePaginationProps) {
  return (
    <nav className="table-pagination" aria-label={`${label} pagination`}>
      <label className="table-pagination-size">
        <span>Rows per page</span>
        <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
          {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
      <span className="table-pagination-range" aria-live="polite">
        {startRow}–{endRow} of {totalRows}
      </span>
      <div className="table-pagination-nav">
        <button type="button" onClick={() => setPageIndex(0)} disabled={pageIndex === 0} aria-label="First page">
          <ChevronFirst size={15} />
        </button>
        <button type="button" onClick={() => setPageIndex(pageIndex - 1)} disabled={pageIndex === 0} aria-label="Previous page">
          <ChevronLeft size={15} />
        </button>
        <span aria-current="page">{pageIndex + 1} of {pageCount}</span>
        <button type="button" onClick={() => setPageIndex(pageIndex + 1)} disabled={pageIndex >= pageCount - 1} aria-label="Next page">
          <ChevronRight size={15} />
        </button>
        <button type="button" onClick={() => setPageIndex(pageCount - 1)} disabled={pageIndex >= pageCount - 1} aria-label="Last page">
          <ChevronLast size={15} />
        </button>
      </div>
    </nav>
  );
}

function downloadText(content: string, mimeType: string, fileName: string) {
  const safeName = fileName.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "table-export";
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = safeName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function TableExportActions<T>({
  rows,
  columns,
  fileName,
  label = "Export",
}: {
  rows: readonly T[];
  columns: readonly TableExportColumn<T>[];
  fileName: string;
  label?: string;
}) {
  const exportRows = useCallback((format: "csv" | "json") => {
    const body = format === "csv" ? createTableCsv(rows, columns) : createTableJson(rows, columns);
    downloadText(body, format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8", `${fileName}.${format}`);
  }, [columns, fileName, rows]);

  return (
    <div className="table-export-actions" aria-label={`${label} data`}>
      <button className="button" type="button" onClick={() => exportRows("csv")} disabled={rows.length === 0}>
        <Download size={13} /> CSV
      </button>
      <button className="button" type="button" onClick={() => exportRows("json")} disabled={rows.length === 0}>
        <FileJson2 size={13} /> JSON
      </button>
    </div>
  );
}
