"use client";

import { FileUp, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";

type FileDropzoneProps = {
  accept?: string;
  maxSizeBytes?: number;
  multiple?: boolean;
  label?: string;
  hint?: string;
  icon?: typeof FileUp;
  onFiles: (files: File[]) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
  className?: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function humanMaxSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${Math.round(bytes / (1024 * 1024))} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function FileDropzone({
  accept,
  maxSizeBytes = 25 * 1024 * 1024,
  multiple = false,
  label,
  hint,
  icon: Icon = FileUp,
  onFiles,
  onError,
  disabled = false,
  className = "",
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const acceptExtensions = accept
    ?.split(",")
    .map((s) => s.trim())
    .filter((s) => s.startsWith("."))
    .map((s) => s.toLowerCase()) ?? [];

  const acceptMimes = accept
    ?.split(",")
    .map((s) => s.trim())
    .filter((s) => !s.startsWith(".")) ?? [];

  const validateFile = useCallback(
    (file: File): string | null => {
      if (acceptExtensions.length || acceptMimes.length) {
        const ext = "." + file.name.split(".").pop()?.toLowerCase();
        const matchesExt = acceptExtensions.length === 0 || acceptExtensions.includes(ext);
        const matchesMime = acceptMimes.length === 0 || acceptMimes.some((m) => file.type === m || (m.endsWith("/*") && file.type.startsWith(m.slice(0, -1))));
        if (!matchesExt && !matchesMime) {
          return `"${file.name}" is not an accepted file type.`;
        }
      }
      if (file.size > maxSizeBytes) {
        return `"${file.name}" exceeds the ${humanMaxSize(maxSizeBytes)} limit (${formatSize(file.size)}).`;
      }
      return null;
    },
    [acceptExtensions, acceptMimes, maxSizeBytes],
  );

  const processFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      const toProcess = multiple ? files : files.slice(0, 1);
      const errors: string[] = [];
      const valid: File[] = [];

      for (const file of toProcess) {
        const err = validateFile(file);
        if (err) errors.push(err);
        else valid.push(file);
      }

      if (errors.length) {
        onError?.(errors.join(" "));
      }

      if (valid.length) {
        setSelectedFiles(multiple ? (prev) => [...prev, ...valid] : valid);
        onFiles(valid);
      }
    },
    [multiple, onError, onFiles, validateFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;
      processFiles(e.dataTransfer.files);
    },
    [disabled, processFiles],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) processFiles(e.target.files);
      e.target.value = "";
    },
    [processFiles],
  );

  const removeFile = useCallback(
    (index: number) => {
      setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    },
    [],
  );

  const clearAll = useCallback(() => {
    setSelectedFiles([]);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const displayLabel = label ?? (multiple ? "Drop files here, or browse" : "Drop a file here, or browse");
  const displayHint = hint ?? `Max ${humanMaxSize(maxSizeBytes)}${acceptExtensions.length ? ` · ${acceptExtensions.join(", ")}` : ""}`;

  return (
    <div className={`fdz-wrapper ${className}`.trim()}>
      <div
        className={`fdz-zone${isDragging ? " fdz-dragging" : ""}${disabled ? " fdz-disabled" : ""}`}
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        role="presentation"
      >
        <Icon size={22} className="fdz-icon" />
        <p className="fdz-label">
          {displayLabel.split(", or ")[0]},{" "}
          or{" "}
          <button
            type="button"
            className="fdz-browse"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
          >
            browse
          </button>
        </p>
        <span className="fdz-hint">{displayHint}</span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleChange}
          disabled={disabled}
          hidden
        />
      </div>

      {selectedFiles.length > 0 && (
        <div className="fdz-file-list">
          {selectedFiles.map((file, i) => (
            <div className="fdz-file-row" key={`${file.name}-${file.size}-${i}`}>
              <FileUp size={14} />
              <div className="fdz-file-info">
                <strong>{file.name}</strong>
                <span>{formatSize(file.size)}</span>
              </div>
              <button
                type="button"
                className="fdz-file-remove"
                onClick={() => removeFile(i)}
                aria-label={`Remove ${file.name}`}
              >
                <X size={14} />
              </button>
            </div>
          ))}
          {multiple && selectedFiles.length > 1 && (
            <button type="button" className="fdz-clear-all" onClick={clearAll}>
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
