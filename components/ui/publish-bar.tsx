"use client";

import { useState } from "react";
import {
  ChevronDown,
  Eye,
  RotateCcw,
  Send,
  Trash2,
  Undo2,
  Shield,
  Layers,
} from "lucide-react";

export type PublishBarProps = {
  clientId: string;
  draftCount: number;
  onPreview?: () => void;
};

type ResetMode =
  | "discard_drafts"
  | "rollback"
  | "reset_baseline"
  | "remove_overrides"
  | "reset_layout";

const RESET_OPTIONS: { mode: ResetMode; label: string; icon: React.ReactNode; description: string }[] = [
  { mode: "discard_drafts", label: "Discard unpublished changes", icon: <Undo2 size={14} />, description: "Revert draft state to last published version" },
  { mode: "reset_baseline", label: "Reset to baseline", icon: <Shield size={14} />, description: "Restore the first (or marked) baseline version" },
  { mode: "remove_overrides", label: "Remove overrides", icon: <Trash2 size={14} />, description: "Delete manual overrides on synced metrics" },
  { mode: "reset_layout", label: "Reset layout to template", icon: <Layers size={14} />, description: "Recreate sections from the default template" },
];

export function PublishBar({ clientId, draftCount, onPreview }: PublishBarProps) {
  const [publishing, setPublishing] = useState(false);
  const [resetting, setResetting] = useState<ResetMode | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handlePublish() {
    if (!window.confirm(`Publish ${draftCount} draft change${draftCount !== 1 ? "s" : ""} to the client portal?`)) return;
    setPublishing(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/clients/${clientId}/versions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: label || undefined }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage({ type: "error", text: body?.error ?? "Publish failed." });
        return;
      }
      setMessage({ type: "success", text: `Version ${body.version.version} published.` });
      setLabel("");
      window.setTimeout(() => window.location.reload(), 800);
    } catch {
      setMessage({ type: "error", text: "Network error. Try again." });
    } finally {
      setPublishing(false);
    }
  }

  async function handleReset(mode: ResetMode) {
    const option = RESET_OPTIONS.find((o) => o.mode === mode);
    if (!window.confirm(`${option?.label ?? mode}? This cannot be undone.`)) return;
    setResetting(mode);
    setResetOpen(false);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/clients/${clientId}/reset`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage({ type: "error", text: body?.error ?? "Reset failed." });
        return;
      }
      setMessage({ type: "success", text: `Reset complete (${body.result.affected} items affected).` });
      window.setTimeout(() => window.location.reload(), 800);
    } catch {
      setMessage({ type: "error", text: "Network error. Try again." });
    } finally {
      setResetting(null);
    }
  }

  return (
    <div className="publish-bar">
      <div className="publish-bar__left">
        <button
          className="button ghost"
          onClick={onPreview}
          type="button"
        >
          <Eye size={15} /> Preview
        </button>
        <input
          className="publish-bar__label-input"
          type="text"
          placeholder="Version label (optional)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={100}
        />
      </div>

      <div className="publish-bar__right">
        {message && (
          <span className={`publish-bar__message publish-bar__message--${message.type}`}>
            {message.text}
          </span>
        )}

        <div className="publish-bar__reset-group">
          <button
            className="button"
            onClick={() => setResetOpen(!resetOpen)}
            disabled={resetting != null}
            type="button"
          >
            <RotateCcw size={14} /> Reset
            <ChevronDown size={13} />
          </button>
          {resetOpen && (
            <div className="publish-bar__reset-menu">
              {RESET_OPTIONS.map((opt) => (
                <button
                  key={opt.mode}
                  className="publish-bar__reset-option"
                  onClick={() => handleReset(opt.mode)}
                  disabled={resetting != null}
                  type="button"
                >
                  <span className="publish-bar__reset-icon">{opt.icon}</span>
                  <span>
                    <strong>{opt.label}</strong>
                    <small>{opt.description}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          className="button primary"
          onClick={handlePublish}
          disabled={publishing || draftCount === 0}
          type="button"
        >
          <Send size={14} />
          Publish changes{draftCount > 0 ? ` (${draftCount})` : ""}
        </button>
      </div>
    </div>
  );
}
