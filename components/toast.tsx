"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

type ToastMessage = {
  id: number;
  type: ToastType;
  text: string;
  removing?: boolean;
};

let nextId = 0;
const listeners = new Set<(msg: ToastMessage) => void>();

export function toast(type: ToastType, text: string) {
  const msg: ToastMessage = { id: ++nextId, type, text };
  listeners.forEach((fn) => fn(msg));
}

const icons: Record<ToastType, typeof Info> = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
};

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handler = (msg: ToastMessage) => {
      setToasts((prev) => [...prev, msg]);
      window.setTimeout(() => {
        setToasts((prev) =>
          prev.map((t) => (t.id === msg.id ? { ...t, removing: true } : t)),
        );
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== msg.id));
        }, 300);
      }, 4000);
    };
    listeners.add(handler);
    return () => { listeners.delete(handler); };
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, removing: true } : t)),
    );
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 300);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => {
        const Icon = icons[t.type];
        return (
          <div
            key={t.id}
            className={`toast toast--${t.type}${t.removing ? " toast--removing" : ""}`}
            role="status"
          >
            <Icon size={16} />
            <span className="toast__text">{t.text}</span>
            <button
              className="toast__close"
              type="button"
              aria-label="Dismiss"
              onClick={() => dismiss(t.id)}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
