"use client";

import { CalendarRange, CheckCircle2, FileSpreadsheet, Loader2, ShieldCheck, Upload, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { FileDropzone } from "./file-dropzone";
import { TableExportActions, TablePagination, useTablePagination } from "./ui/table-tools";
import type { TableExportColumn } from "../lib/table-export";

type PreviewRow = {
  line: number;
  metricKey: string;
  periodStart: string;
  periodEnd: string;
  value: string;
  source: string;
};

type ValidationError = {
  line: number;
  field: string;
  message: string;
};

type ImportResult = {
  line: number;
  metricKey: string;
  outcome: "created" | "updated" | "overridden" | "error";
  message?: string;
};

type ImportSummary = {
  total: number;
  created: number;
  updated: number;
  skipped: number;
  errors: number;
  rows: ImportResult[];
};

type Phase = "idle" | "previewing" | "importing" | "done" | "error";

type ImportScreen = "overview" | "analytics" | "website" | "gbp" | "all";

const SCREEN_COPY: Record<ImportScreen, { label: string; description: string; fields: string[] }> = {
  overview: { label: "Overview", description: "Summary cards and cross-channel highlights.", fields: ["Organic sessions", "Search visibility", "GBP actions"] },
  analytics: { label: "Analytics", description: "Google Analytics 4 cards and monthly rows.", fields: ["Users", "Sessions", "Views", "Events", "Conversions"] },
  website: { label: "Website GSC", description: "Organic traffic, Search Console, and keyword visibility.", fields: ["Organic traffic", "Search clicks", "Search impressions", "Search CTR", "Average position", "Top 10 keywords"] },
  gbp: { label: "GBP", description: "Google Business Profile Search and Maps performance.", fields: ["Calls", "Profile views", "Website clicks", "Directions", "Reviews"] },
  all: { label: "All reporting screens", description: "Every supported field across the client portal.", fields: ["All available metrics"] },
};

export function CsvImportPanel({ clientId, screen = "all" }: { clientId: string; screen?: ImportScreen }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeScreen: ImportScreen = screen !== "all" ? screen : pathname.includes("/analytics") ? "analytics" : pathname.includes("/gbp") ? "gbp" : pathname.includes("/website-seo") ? "website" : pathname === "/portal" ? "overview" : searchParams.get("step") === "gbp" ? "gbp" : searchParams.get("step") === "website" ? "website" : "all";
  const screenCopy = SCREEN_COPY[activeScreen];
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewPagination = useTablePagination(preview, `${file?.name ?? ""}|${preview.length}`);
  const previewExportColumns: TableExportColumn<PreviewRow>[] = [
    { key: "line", label: "Source line", getValue: (row) => row.line },
    { key: "metricKey", label: "Metric field", getValue: (row) => row.metricKey },
    { key: "periodStart", label: "Period start", getValue: (row) => row.periodStart },
    { key: "periodEnd", label: "Period end", getValue: (row) => row.periodEnd },
    { key: "value", label: "Value", getValue: (row) => row.value },
    { key: "source", label: "Source", getValue: (row) => row.source },
  ];

  const reset = useCallback(() => {
    setPhase("idle");
    setFile(null);
    setPreview([]);
    setValidationErrors([]);
    setSummary(null);
    setErrorMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleFile = useCallback(async (selectedFile: File) => {
    const fileName = selectedFile.name.toLowerCase();
    if (!fileName.endsWith(".xlsx")) {
      setErrorMessage("Please select an Excel workbook (.xlsx).");
      setPhase("error");
      return;
    }

    setFile(selectedFile);
    setPhase("previewing");
    setErrorMessage("");
    setValidationErrors([]);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`/api/admin/clients/${clientId}/import-csv?dry_run=1&screen=${activeScreen}`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.validationErrors) {
          setValidationErrors(data.validationErrors);
          setErrorMessage(`${data.validationErrors.length} validation error${data.validationErrors.length !== 1 ? "s" : ""} found.`);
        } else {
          setErrorMessage(data.error ?? "Failed to validate the Excel workbook.");
        }
        setPhase("error");
        return;
      }

      setPreview(data.rows ?? []);
    } catch {
      setErrorMessage("Could not connect to the server.");
      setPhase("error");
    }
  }, [activeScreen, clientId]);

  const handleImport = useCallback(async () => {
    if (!file) return;
    setPhase("importing");
    setErrorMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`/api/admin/clients/${clientId}/import-csv?screen=${activeScreen}`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error ?? "Import failed.");
        setPhase("error");
        return;
      }

      setSummary(data.summary);
      setPhase("done");
      router.refresh();
    } catch {
      setErrorMessage("Could not connect to the server.");
      setPhase("error");
    }
  }, [activeScreen, clientId, file, router]);


  return (
    <section id="csv-import" className="card panel csv-import-panel csv-import-panel-premium">
      <div className="panel-heading">
        <div>
          <div className="csv-import-kicker"><span className="csv-import-kicker-dot" /> Screen-by-screen import</div>
          <h2>Import {screenCopy.label} data</h2>
          <p>{screenCopy.description} Upload only the fields for this screen, review the values, then import.</p>
        </div>
        <div className="csv-import-heading-icon"><Upload size={18} /></div>
      </div>

      <div className="csv-import-scope">
        <div className="csv-import-scope-icon"><ShieldCheck size={16} /></div>
        <div><strong>{screenCopy.label} fields only</strong><span>{screenCopy.fields.join(" · ")} · Enter values in the value column</span></div>
          <span className="csv-import-scope-badge">{activeScreen === "all" ? "Full catalog" : "Focused screen"}</span>
      </div>

      <div className="csv-import-template">
        <div className="csv-import-template-copy"><CalendarRange size={15} /><span><strong>{["website", "analytics", "gbp"].includes(activeScreen) ? "Six reporting periods included" : "Reporting periods included"}</strong><small>{["website", "analytics", "gbp"].includes(activeScreen) ? "Edit the yellow Value column for each month. The screen Summary tab shows the cards and Results by month." : "Fill the reporting periods to unlock comparisons on the client screen."}</small></span></div>
        <div className="csv-import-template-actions">
          <a href={`/api/admin/clients/${clientId}/import-csv/template?screen=${activeScreen}&include_previous=1&format=xlsx`} download className="button csv-import-download csv-import-excel">
            <FileSpreadsheet size={14} /> Download Excel template
          </a>
        </div>
      </div>

      {/* Upload area */}
      {phase === "idle" || phase === "error" ? (
        <>
          <FileDropzone
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            maxSizeBytes={2 * 1024 * 1024}
            label="Drag an Excel workbook here, or browse"
            hint="Accepts .xlsx up to 2 MB · max 500 rows per import"
            onFiles={(files) => { if (files[0]) void handleFile(files[0]); }}
            onError={(msg) => { setErrorMessage(msg); setPhase("error"); }}
            className="csv-import-dropzone-wrap"
          />

          {errorMessage && (
            <div className="csv-import-error">
              <strong>{errorMessage}</strong>
              {validationErrors.length > 0 && (
                <ul>
                  {validationErrors.slice(0, 10).map((error, index) => (
                    <li key={`${error.line}-${index}`}>Line {error.line}, {error.field}: {error.message}</li>
                  ))}
                  {validationErrors.length > 10 && <li>…and {validationErrors.length - 10} more</li>}
                </ul>
              )}
              <button type="button" className="button" onClick={reset}>Try again</button>
            </div>
          )}
        </>
      ) : null}

      {/* Preview table */}
      {phase === "previewing" && preview.length > 0 && (
        <div className="csv-import-preview">
          <div className="csv-import-preview-heading">
            <strong>{preview.length} row{preview.length !== 1 ? "s" : ""} ready to review</strong>
            <span>{screenCopy.label} · {file?.name}</span>
            <TableExportActions rows={preview} columns={previewExportColumns} fileName="import-preview" label="import preview data" />
          </div>
          <div className="csv-import-table-wrap">
            <table className="csv-import-table">
              <thead>
                <tr>
                  <th>Metric field</th>
                  <th>Period</th>
                  <th>Value</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {previewPagination.pageRows.map((row) => (
                  <tr key={`${row.line}-${row.metricKey}`}>
                    <td><code>{row.metricKey}</code></td>
                    <td>{row.periodStart} → {row.periodEnd}</td>
                    <td className="csv-import-value">{Number(row.value).toLocaleString()}</td>
                    <td><span className="csv-import-source-badge">{row.source}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination label="Import preview" {...previewPagination} />
          <div className="csv-import-actions">
            <button type="button" className="button primary" onClick={handleImport}>
              <CheckCircle2 size={14} /> Confirm import
            </button>
            <button type="button" className="button" onClick={reset}>
              <X size={14} /> Cancel
            </button>
          </div>
        </div>
      )}

      {phase === "previewing" && preview.length === 0 && (
        <div className="csv-import-loading">
          <Loader2 size={20} className="spin" />
          <p>Validating {file?.name ?? "Excel workbook"}…</p>
        </div>
      )}

      {/* Loading state */}
      {phase === "importing" && (
        <div className="csv-import-loading">
          <Loader2 size={20} className="spin" />
          <p>Importing {preview.length} metric value{preview.length !== 1 ? "s" : ""}…</p>
        </div>
      )}

      {/* Results */}
      {phase === "done" && summary && (
        <div className="csv-import-results">
          <p className="save-status"><CheckCircle2 size={14} /> Imported values are stored in Managed DB data, and the client portal now uses that source.</p>
          <div className="csv-import-summary-grid">
            <div className="csv-import-stat"><strong>{summary.created}</strong><span>Created</span></div>
            <div className="csv-import-stat"><strong>{summary.updated}</strong><span>Updated</span></div>
            <div className="csv-import-stat"><strong>{summary.skipped}</strong><span>Skipped</span></div>
            <div className="csv-import-stat"><strong>{summary.errors}</strong><span>Errors</span></div>
          </div>
          {summary.rows.filter((row) => row.outcome === "error").length > 0 && (
            <ul className="csv-import-error-list">
              {summary.rows.filter((row) => row.outcome === "error").map((row) => (
                <li key={row.line}>Line {row.line} ({row.metricKey}): {row.message}</li>
              ))}
            </ul>
          )}
          <button type="button" className="button" onClick={reset}>Import another file</button>
        </div>
      )}
    </section>
  );
}
