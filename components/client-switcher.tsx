"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, Plus } from "lucide-react";

type SwitcherClient = {
  id: string;
  businessName: string;
  initials: string;
  status: "Active" | "Paused";
};

export function ClientSwitcher({ collapsed }: { collapsed?: boolean }) {
  const [clients, setClients] = useState<SwitcherClient[]>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/clients?fields=switcher")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : data.clients ?? [];
        setClients(
          list.map((c: { id: string; businessName: string; status: string }) => ({
            id: c.id,
            businessName: c.businessName,
            initials: c.businessName
              .split(" ")
              .map((w: string) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase(),
            status: c.status === "ACTIVE" ? ("Active" as const) : ("Paused" as const),
          })),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const filtered = query
    ? clients.filter((c) =>
        c.businessName.toLowerCase().includes(query.toLowerCase()),
      )
    : clients;

  if (collapsed) {
    return (
      <Link
        className="client-switcher-collapsed"
        href="/admin/clients"
        title="Client workspaces"
      >
        <ChevronDown size={14} />
      </Link>
    );
  }

  return (
    <div className="client-switcher" ref={menuRef}>
      <button
        className="client-switcher__trigger"
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setQuery("");
        }}
      >
        <span className="client-switcher__label">Client workspaces</span>
        <ChevronDown
          size={13}
          className={open ? "client-switcher__chevron--open" : ""}
        />
      </button>
      {open && (
        <div className="client-switcher__menu">
          <div className="client-switcher__search">
            <Search size={13} />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients…"
            />
          </div>
          <div className="client-switcher__list">
            {filtered.length === 0 && (
              <div className="client-switcher__empty">No clients found</div>
            )}
            {filtered.slice(0, 8).map((client) => (
              <Link
                key={client.id}
                className="client-switcher__item"
                href={`/admin/clients/${client.id}`}
                onClick={() => setOpen(false)}
              >
                <span className="client-switcher__avatar">
                  {client.initials}
                </span>
                <span className="client-switcher__name">
                  {client.businessName}
                </span>
                <span
                  className={`client-switcher__status client-switcher__status--${client.status.toLowerCase()}`}
                />
              </Link>
            ))}
          </div>
          <Link
            className="client-switcher__add"
            href="/admin/clients/new"
            onClick={() => setOpen(false)}
          >
            <Plus size={13} /> Add client
          </Link>
        </div>
      )}
    </div>
  );
}
