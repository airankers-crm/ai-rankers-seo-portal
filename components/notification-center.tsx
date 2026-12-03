"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCircle2, FileText, RefreshCw, Sparkles, TrendingUp, X } from "lucide-react";
import { getPortalClientJson, invalidatePortalClientCache } from "../lib/portal-client-cache";

type NotificationItem = {
  id: string;
  type: "report" | "sync" | "goal" | "milestone";
  title: string;
  body: string;
  time: string;
  read: boolean;
};

const typeIcons = {
  report: FileText,
  sync: RefreshCw,
  goal: Sparkles,
  milestone: TrendingUp,
} as const;

const typeTones = {
  report: "green",
  sync: "blue",
  goal: "orange",
  milestone: "purple",
} as const;

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function NotificationCenter({ mode }: { mode: "portal" | "admin" }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const endpoint = mode === "admin" ? "/api/admin/notification-feed" : "/api/portal/notification-feed";

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await getPortalClientJson<{ items: NotificationItem[] }>(endpoint, { ttlMs: 30_000 });
        if (active) {
          setItems(data.items ?? []);
          setLoadError(false);
          setLoaded(true);
        }
      } catch {
        if (active) {
          setItems([]);
          setLoadError(true);
          setLoaded(true);
        }
      }
    }

    void load();
    const interval = window.setInterval(() => void load(), 60_000);
    return () => { active = false; window.clearInterval(interval); };
  }, [endpoint]);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const persistRead = useCallback(async (payload: { id: string } | { all: true }) => {
    const response = await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Notification update failed with ${response.status}.`);
    invalidatePortalClientCache(endpoint);
  }, [endpoint]);

  const markAllRead = useCallback(() => {
    const previous = items;
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    void persistRead({ all: true }).catch(() => setItems(previous));
  }, [items, persistRead]);

  const markRead = useCallback((id: string) => {
    const previous = items;
    if (previous.find((item) => item.id === id)?.read) return;
    setItems((current) => current.map((item) => (item.id === id ? { ...item, read: true } : item)));
    void persistRead({ id }).catch(() => setItems(previous));
  }, [items, persistRead]);

  const unreadCount = items.filter((item) => !item.read).length;

  return (
    <div className="notification-center">
      <button
        ref={triggerRef}
        className="notification-bell"
        type="button"
        aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
        title="Notifications"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && <div className="notification-backdrop" onClick={() => setOpen(false)} />}
      {open && (
        <div ref={panelRef} className="notification-panel" role="dialog" aria-label="Notifications">
          <div className="notification-panel__header">
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button className="notification-panel__mark-read" type="button" onClick={markAllRead}>
                Mark all read
              </button>
            )}
            <button className="notification-panel__close" type="button" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={15} />
            </button>
          </div>

          <div className="notification-panel__list">
            {!loaded ? (
              <div className="notification-panel__empty">Loading…</div>
            ) : loadError ? (
              <div className="notification-panel__empty">Notifications are temporarily unavailable.</div>
            ) : items.length === 0 ? (
              <div className="notification-panel__empty">
                <CheckCircle2 size={20} />
                <span>All caught up — no new notifications.</span>
              </div>
            ) : (
              items.map((item) => {
                const Icon = typeIcons[item.type];
                const tone = typeTones[item.type];
                return (
                  <button
                    key={item.id}
                    className={`notification-item${item.read ? "" : " notification-item--unread"}`}
                    type="button"
                    onClick={() => markRead(item.id)}
                  >
                    <span className={`notification-item__icon notification-item__icon--${tone}`}>
                      <Icon size={14} />
                    </span>
                    <div className="notification-item__content">
                      <strong>{item.title}</strong>
                      <span>{item.body}</span>
                    </div>
                    <span className="notification-item__time">{timeAgo(item.time)}</span>
                    {!item.read && <span className="notification-item__dot" aria-label="Unread" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
