"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Building2,
  ClipboardList,
  Clock,
  FileText,
  LayoutDashboard,
  LineChart,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Upload,
  UsersRound,
} from "lucide-react";

type CommandItem = {
  id: string;
  label: string;
  section: string;
  href: string;
  icon: typeof Search;
  keywords: string;
};

const portalCommands: CommandItem[] = [
  { id: "p-overview", label: "Overview", section: "Portal", href: "/portal", icon: LayoutDashboard, keywords: "home dashboard" },
  { id: "p-website", label: "Website SEO", section: "Portal", href: "/portal/website-seo", icon: BarChart3, keywords: "gsc search console rankings" },
  { id: "p-analytics", label: "Analytics", section: "Portal", href: "/portal/analytics", icon: LineChart, keywords: "ga4 traffic sessions" },
  { id: "p-gbp", label: "Google Business Profile", section: "Portal", href: "/portal/gbp", icon: Building2, keywords: "local maps reviews" },
  { id: "p-reports", label: "Reports", section: "Portal", href: "/portal/reports", icon: FileText, keywords: "published documents" },
  { id: "p-feedback", label: "Feedback", section: "Portal", href: "/portal/feedback", icon: MessageCircle, keywords: "support help questions" },
  { id: "p-settings", label: "Settings", section: "Portal", href: "/portal/settings", icon: Settings2, keywords: "account preferences" },
];

const adminCommands: CommandItem[] = [
  { id: "a-overview", label: "Workspace overview", section: "Admin", href: "/admin", icon: LayoutDashboard, keywords: "home dashboard pulse" },
  { id: "a-clients", label: "Clients", section: "Admin", href: "/admin/clients", icon: UsersRound, keywords: "workspaces businesses" },
  { id: "a-new-client", label: "Add new client", section: "Actions", href: "/admin/clients/new", icon: Plus, keywords: "create workspace onboard" },
  { id: "a-sales", label: "Sales intake", section: "Admin", href: "/admin/sales-intake", icon: ClipboardList, keywords: "leads pipeline" },
  { id: "a-reports", label: "Reports", section: "Admin", href: "/admin/reports", icon: FileText, keywords: "published documents" },
  { id: "a-feedback", label: "Client feedback", section: "Admin", href: "/admin/feedback", icon: MessageCircle, keywords: "support messages" },
  { id: "a-users", label: "Manage users", section: "Administration", href: "/admin/users", icon: UsersRound, keywords: "team members permissions" },
  { id: "a-integrations", label: "Integrations", section: "Administration", href: "/admin/integrations", icon: Settings2, keywords: "google api connections" },
  { id: "a-settings", label: "Workspace settings", section: "Administration", href: "/admin/settings", icon: ShieldCheck, keywords: "configuration preferences" },
  { id: "a-audit", label: "Audit activity", section: "Operations", href: "/admin/audit", icon: ShieldCheck, keywords: "logs history actions" },
  { id: "a-sync", label: "Sync health", section: "Operations", href: "/admin/sync-health", icon: RefreshCw, keywords: "integration status google" },
  { id: "a-import", label: "Import data", section: "Actions", href: "/admin/clients", icon: Upload, keywords: "csv upload metrics" },
];

const RECENT_KEY = "cmd-recent";
const MAX_RECENT = 5;

function getRecentIds(): string[] {
  try { const v = localStorage.getItem(RECENT_KEY); return v ? JSON.parse(v) : []; } catch { return []; }
}

function saveRecent(id: string) {
  try {
    const ids = getRecentIds().filter((r) => r !== id);
    ids.unshift(id);
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, MAX_RECENT)));
  } catch {}
}

export function CommandPalette({ mode }: { mode: "portal" | "admin" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const commands = mode === "admin" ? adminCommands : portalCommands;

  const filtered = useMemo(() => {
    if (!query.trim()) {
      const recentIds = getRecentIds();
      const recentItems = recentIds.map((id) => commands.find((c) => c.id === id)).filter(Boolean) as CommandItem[];
      if (recentItems.length > 0) {
        const recentSet = new Set(recentIds);
        const rest = commands.filter((c) => !recentSet.has(c.id));
        return [...recentItems.map((c) => ({ ...c, section: "Recent" })), ...rest];
      }
      return commands;
    }
    const q = query.toLowerCase();
    return commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) ||
        cmd.section.toLowerCase().includes(q) ||
        cmd.keywords.includes(q),
    );
  }, [commands, query]);

  const sections = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const list = map.get(item.section) ?? [];
      list.push(item);
      map.set(item.section, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const navigate = useCallback(
    (href: string, id?: string) => {
      if (id) saveRecent(id);
      setOpen(false);
      setQuery("");
      router.push(href);
    },
    [router],
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery("");
        setSelectedIndex(0);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
      scrollToSelected(Math.min(selectedIndex + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
      scrollToSelected(Math.max(selectedIndex - 1, 0));
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      navigate(filtered[selectedIndex].href, filtered[selectedIndex].id);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function scrollToSelected(index: number) {
    const list = listRef.current;
    if (!list) return;
    const items = list.querySelectorAll("[data-cmd-item]");
    items[index]?.scrollIntoView({ block: "nearest" });
  }

  if (!open) return null;

  let flatIndex = -1;

  return (
    <div
      className="cmd-backdrop"
      role="presentation"
      onClick={() => setOpen(false)}
    >
      <div
        className="cmd-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cmd-search">
          <Search size={18} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search pages, actions, settings…"
            aria-label="Search commands"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </div>

        <div className="cmd-list" ref={listRef}>
          {sections.length === 0 && (
            <div className="cmd-empty">No results for &ldquo;{query}&rdquo;</div>
          )}
          {sections.map(([section, items]) => (
            <div key={section} className="cmd-section">
              <div className="cmd-section-label">{section}</div>
              {items.map((item) => {
                flatIndex++;
                const idx = flatIndex;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    data-cmd-item
                    className={`cmd-item${idx === selectedIndex ? " cmd-item--active" : ""}`}
                    type="button"
                    onClick={() => navigate(item.href, item.id)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="cmd-footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
