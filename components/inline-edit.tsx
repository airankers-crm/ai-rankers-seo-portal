"use client";

import { Check, Pencil, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "./toast";

type InlineEditProps = {
  value: string;
  field: string;
  clientId: string;
  label: string;
  type?: "text" | "email" | "tel" | "url";
  placeholder?: string;
  maxLength?: number;
  validate?: (value: string) => string | null;
  onSaved?: (newValue: string) => void;
};

export function InlineEdit({
  value,
  field,
  clientId,
  label,
  type = "text",
  placeholder,
  maxLength,
  validate,
  onSaved,
}: InlineEditProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const startEdit = useCallback(() => {
    setDraft(value);
    setEditing(true);
  }, [value]);

  const cancel = useCallback(() => {
    setEditing(false);
    setDraft(value);
  }, [value]);

  const save = useCallback(async () => {
    const trimmed = draft.trim();
    if (trimmed === value) {
      setEditing(false);
      return;
    }

    if (validate) {
      const error = validate(trimmed);
      if (error) {
        toast("error", error);
        return;
      }
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/admin/clients/${clientId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ [field]: trimmed || null }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        toast("error", body?.error || `Could not save ${label.toLowerCase()}`);
        return;
      }

      toast("success", `${label} updated`);
      setEditing(false);
      onSaved?.(trimmed);
    } catch {
      toast("error", "Network error — please try again");
    } finally {
      setSaving(false);
    }
  }, [draft, value, field, clientId, label, validate, onSaved]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      void save();
    } else if (e.key === "Escape") {
      cancel();
    }
  }

  if (!editing) {
    return (
      <button
        className="inline-edit-display"
        type="button"
        onClick={startEdit}
        title={`Edit ${label.toLowerCase()}`}
      >
        <span className={value ? "" : "inline-edit-empty"}>
          {value || placeholder || "Not provided"}
        </span>
        <Pencil size={12} className="inline-edit-pencil" />
      </button>
    );
  }

  return (
    <div className="inline-edit-form">
      <input
        ref={inputRef}
        type={type}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          if (!saving) cancel();
        }}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={saving}
        aria-label={label}
      />
      <button
        className="inline-edit-save"
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => void save()}
        disabled={saving}
        aria-label="Save"
      >
        <Check size={14} />
      </button>
      <button
        className="inline-edit-cancel"
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={cancel}
        disabled={saving}
        aria-label="Cancel"
      >
        <X size={14} />
      </button>
    </div>
  );
}
