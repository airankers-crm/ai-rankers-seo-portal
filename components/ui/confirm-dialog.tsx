"use client";

import { useCallback, useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ open, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel", variant = "default", onConfirm, onCancel }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onCancel]);

  const handleBackdropClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onCancel();
  }, [onCancel]);

  if (!open) return null;

  return (
    <div className="confirm-dialog-backdrop" onClick={handleBackdropClick}>
      <div ref={dialogRef} className="confirm-dialog" role="alertdialog" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-desc">
        <button className="confirm-dialog__close" type="button" aria-label="Close" onClick={onCancel}><X size={15} /></button>
        <div className="confirm-dialog__body">
          {variant === "danger" && <span className="confirm-dialog__icon"><AlertTriangle size={18} /></span>}
          <h2 id="confirm-dialog-title" className="confirm-dialog__title">{title}</h2>
          <p id="confirm-dialog-desc" className="confirm-dialog__desc">{description}</p>
        </div>
        <div className="confirm-dialog__actions">
          <button type="button" className="button" onClick={onCancel}>{cancelLabel}</button>
          <button ref={confirmRef} type="button" className={`button primary${variant === "danger" ? " danger" : ""}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
