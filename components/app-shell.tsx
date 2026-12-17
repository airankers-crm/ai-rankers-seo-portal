"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SignOutButton } from "./sign-out-button";
import { PortalLiveSync } from "./portal-live-sync";
import { PortalPreferenceEffects } from "./portal-preference-effects";
import { getPortalClientJson, invalidatePortalClientCache } from "../lib/portal-client-cache";
import { useAllowedScreens } from "./screen-access-provider";
import { ClientSwitcher } from "./client-switcher";
import {
  BarChart3,
  Building2,
  ClipboardList,
  ChevronDown,
  CircleHelp,
  FileText,
  LayoutDashboard,
  MessageCircle,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Target,
  UsersRound,
  LineChart,
  Webhook,
  X,
} from "lucide-react";
import { CommandPalette } from "./command-palette";
import { ToastContainer } from "./toast";
import { NotificationCenter } from "./notification-center";
import { RouteProgress } from "./route-progress";
import { ThemeToggle } from "./theme-toggle";
import { DemoBanner } from "./demo-banner";

type AppShellProps = {
  children: React.ReactNode;
  mode: "portal" | "admin";
  clientName?: string;
  brandMark?: string;
  brandAccent?: string;
  activeNav?: string;
  hiddenNav?: string[];
  allowedScreens?: string[];
  shellVariant?: "analytics" | "analytics-details";
  isDemo?: boolean;
};

type PortalService = "website" | "analytics" | "gbp";
type PortalServiceEntitlements = Record<PortalService, boolean>;
type NavItem = { label: string; href: string; icon: typeof LayoutDashboard; service?: PortalService };
type NavGroup = { label: string; items: NavItem[] };

const portalNavGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", href: "/portal", icon: LayoutDashboard },
      { label: "Website GSC", href: "/portal/website-seo", icon: BarChart3, service: "website" },
      { label: "Analytics", href: "/portal/analytics", icon: LineChart, service: "analytics" },
      { label: "GBP", href: "/portal/gbp", icon: Building2, service: "gbp" },
    ],
  },
  {
    label: "Performance",
    items: [{ label: "Goals", href: "/portal/goals", icon: Target }],
  },
  {
    label: "Support",
    items: [{ label: "Feedback", href: "/portal/feedback", icon: MessageCircle }],
  },
  {
    label: "Reporting",
    items: [{ label: "Reports", href: "/portal/reports", icon: FileText }],
  },
  {
    label: "Account",
    items: [{ label: "Settings", href: "/portal/settings", icon: Settings2 }],
  },
];

const adminNavGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Workspace overview", href: "/admin", icon: LayoutDashboard },
      { label: "Clients", href: "/admin/clients", icon: UsersRound },
      { label: "Sales intake", href: "/admin/sales-intake", icon: ClipboardList },
    ],
  },
  {
    label: "Support",
    items: [{ label: "Feedback", href: "/admin/feedback", icon: MessageCircle }],
  },
  {
    label: "Reporting & content",
    items: [
      { label: "Reports", href: "/admin/reports", icon: FileText },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users", href: "/admin/users", icon: UsersRound },
      { label: "Integrations", href: "/admin/integrations", icon: Settings2 },
      { label: "Webhooks", href: "/admin/webhooks", icon: Webhook },
      { label: "Settings", href: "/admin/settings", icon: ShieldCheck },
    ],
  },
  {
    label: "CRM",
    items: [
      { label: "Goals", href: "/admin/goals", icon: Target },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Audit activity", href: "/admin/audit", icon: ShieldCheck },
      { label: "Sync health", href: "/admin/sync-health", icon: RefreshCw },
    ],
  },
];

const screenIdByPath: Record<string, string> = {
  "/portal": "overview",
  "/portal/website-seo": "website-seo",
  "/portal/analytics": "analytics",
  "/portal/gbp": "gbp",
  "/portal/reports": "reports",
  "/portal/feedback": "feedback",
  "/portal/goals": "goals",
  "/portal/settings": "settings",
};

export function AppShell({ children, mode, clientName, brandMark, brandAccent, activeNav, hiddenNav = [], allowedScreens: allowedScreensProp, shellVariant, isDemo: isDemoProp }: AppShellProps) {
  const contextScreens = useAllowedScreens();
  const allowedScreens = allowedScreensProp ?? contextScreens;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      try { return localStorage.getItem("sidebar-collapsed") === "1"; } catch {}
    }
    return false;
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [unreadReports, setUnreadReports] = useState(0);
  const [unreadFeedback, setUnreadFeedback] = useState(0);
  const [portalServices, setPortalServices] = useState<PortalServiceEntitlements | null>(null);
  const [isDemo, setIsDemo] = useState(isDemoProp ?? false);

  useEffect(() => {
    if (isDemoProp !== undefined) return;
    setIsDemo(document.cookie.includes("demo_session="));
  }, [isDemoProp]);
  const pathname = usePathname();
  useEffect(() => {
    if (mode !== "portal" && mode !== "admin") return;
    let active = true;

    if (mode === "portal") {
      void getPortalClientJson<Partial<PortalServiceEntitlements>>("/api/portal/services", { ttlMs: 60_000 }).then((payload) => {
        if (!active) return;
        setPortalServices({ website: payload.website !== false, analytics: payload.analytics !== false, gbp: payload.gbp !== false });
      }).catch(() => {
        // Keep navigation available if entitlement lookup is temporarily unavailable.
      });
    }

    async function refreshNotifications(force = false) {
      try {
        const endpoint = mode === "portal" ? "/api/portal/notifications" : "/api/admin/notifications";
        const payload = await getPortalClientJson<{ reports?: number; feedback?: number }>(endpoint, { ttlMs: 15_000, force });
        if (!active) return;
        if (mode === "portal") setUnreadReports(Number.isFinite(payload.reports) ? Math.max(0, payload.reports ?? 0) : 0);
        else setUnreadFeedback(Number.isFinite(payload.feedback) ? Math.max(0, payload.feedback ?? 0) : 0);
      } catch {
        // Notification badges are helpful but must never block portal navigation.
      }
    }

    void refreshNotifications();
    const interval = window.setInterval(() => void refreshNotifications(), 30_000);
    const onReportSeen = () => {
      if (mode === "portal") invalidatePortalClientCache("/api/portal/notifications");
      void refreshNotifications(true);
    };
    window.addEventListener("portal-report-seen", onReportSeen);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("portal-report-seen", onReportSeen);
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "admin" || pathname !== "/admin/feedback") return;
    let active = true;
    void fetch("/api/admin/notifications", { method: "POST" })
      .then(() => {
        if (!active) return;
        invalidatePortalClientCache("/api/admin/notifications");
        setUnreadFeedback(0);
      })
      .catch(() => {
        // The inbox remains usable if marking notifications read fails.
      });
    return () => {
      active = false;
    };
  }, [mode, pathname]);
  const navGroups: NavGroup[] = mode === "admin" ? adminNavGroups : portalNavGroups;
  const visibleNavGroups = navGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => {
      if (hiddenNav.includes(item.label)) return false;
      if (mode === "portal" && item.service && portalServices && !portalServices[item.service]) return false;
      if (mode === "portal" && allowedScreens && allowedScreens.length > 0) {
        const screenId = screenIdByPath[item.href];
        if (screenId && !allowedScreens.includes(screenId)) return false;
      }
      return true;
    }) }))
    .filter((group) => group.items.length > 0);
  const nav = visibleNavGroups.flatMap((group) => group.items);
  const activeItem = nav
    .filter((item) => pathname === item.href || (item.href !== "/admin" && item.href !== "/portal" && pathname.startsWith(`${item.href}/`)))
    .sort((first, second) => second.href.length - first.href.length)[0];
  const activeLabel = activeItem?.label ?? activeNav ?? (mode === "admin" ? "Workspace overview" : "Overview");
  const clientInitials = clientName?.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "CL";
  const accountName = mode === "admin" ? "Scott" : clientName ?? "Client workspace";
  const accountRole = mode === "admin" ? "AI Rankers admin" : "Client portal";

  useEffect(() => {
    const closeMenus = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMobileOpen(false);
      setAccountOpen(false);
    };
    window.addEventListener("keydown", closeMenus);
    const closeOnHistoryNavigation = () => {
      setMobileOpen(false);
      setAccountOpen(false);
    };
    window.addEventListener("popstate", closeOnHistoryNavigation);
    return () => {
      window.removeEventListener("keydown", closeMenus);
      window.removeEventListener("popstate", closeOnHistoryNavigation);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  return (
    <div className={`app-shell ${mode}-shell${shellVariant ? ` ${shellVariant}-shell` : ""}`}>
      <RouteProgress />
      {mode === "portal" ? <PortalPreferenceEffects /> : null}
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <aside id="portal-navigation" className={`sidebar${mobileOpen ? " open" : ""}${collapsed ? " collapsed" : ""}`}>
        <div className="brand">
          <div className="brand-logo-panel"><Image src="/branding/ai-rankers/brand_logo.webp" alt="The AI Rankers" width={146} height={47} style={{ width: "146px", height: "auto" }} priority /></div>
          <div className="brand-mark-image"><Image src="/branding/ai-rankers/logo-mark-navy.webp" alt="" width={36} height={36} style={{ width: "36px", height: "auto" }} aria-hidden="true" /></div>
          <span className="brand-sub">SEO intelligence</span>
        </div>

        {mode === "admin" ? <ClientSwitcher collapsed={collapsed} /> : <div className="nav-label">Client workspace</div>}
        <nav className="nav-list" aria-label="Primary navigation">
          {visibleNavGroups.map((group) => (
            <div className="nav-group" key={group.label || "primary"}>
              {group.label ? <div className="nav-group-label">{group.label}</div> : null}
              <div className="nav-group-items">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const badgeCount = mode === "portal" && item.href === "/portal/reports" ? unreadReports : mode === "admin" && item.href === "/admin/feedback" ? unreadFeedback : 0;
                  const itemLabel = badgeCount > 0 ? `${item.label} (${badgeCount} unread)` : item.label;
                  return (
                    <Link key={item.label} className={`nav-item${item.label === activeLabel ? " active" : ""}`} href={item.href} aria-label={itemLabel} data-tooltip={collapsed ? itemLabel : undefined} onClick={() => setMobileOpen(false)}>
                      <Icon size={16} strokeWidth={1.8} />
                      <span className="nav-item-label">{item.label}</span>
                      {badgeCount > 0 ? <span className="nav-item-badge" aria-hidden="true">{badgeCount > 9 ? "9+" : badgeCount}</span> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <ThemeToggle collapsed={collapsed} />
          <div className="profile">
            <div className="avatar" style={mode === "portal" ? { backgroundColor: brandAccent } : undefined}>{mode === "admin" ? "SC" : brandMark ?? clientInitials}</div>
            <div className="profile-copy">
            <div className="profile-name">{mode === "admin" ? "Scott" : clientName ?? "Client workspace"}</div>
              <div className="profile-role">{mode === "admin" ? "The AI Rankers admin" : "SEO client"}</div>
            </div>
            <SignOutButton compact={collapsed} />
          </div>
        </div>
      </aside>
      {mobileOpen ? <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /> : null}

      <main className="main" id="main-content">
        <header className="topbar">
          <div className="topbar-leading">
            <button className="icon-button sidebar-toggle" type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed((current) => { const next = !current; try { localStorage.setItem("sidebar-collapsed", next ? "1" : "0"); } catch {} return next; })}>{collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button>
            <button className="icon-button mobile-menu" type="button" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} title={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} aria-controls="portal-navigation" onClick={() => setMobileOpen((current) => !current)}>{mobileOpen ? <X size={17} /> : <Menu size={17} />}</button>
            <div className="breadcrumb"><span>{mode === "admin" ? "The AI Rankers" : "Client portal"}</span><i>/</i><strong>{activeLabel}</strong></div>
          </div>
          <div className="top-actions">
            {mode === "portal" ? <PortalLiveSync /> : <span className="workspace-status"><span className="dot" /> Workspace ready</span>}
            <NotificationCenter mode={mode} />
            <Link className="topbar-help" href={mode === "admin" ? "/admin/feedback" : "/portal/feedback"} aria-label={mode === "admin" ? (unreadFeedback > 0 ? `Open client feedback (${unreadFeedback} unread)` : "Open client feedback") : "Share feedback"} title={mode === "admin" ? "Client feedback" : "Share feedback"}><CircleHelp size={17} />{mode === "admin" && unreadFeedback > 0 ? <span className="topbar-notification-badge" aria-hidden="true">{unreadFeedback > 9 ? "9+" : unreadFeedback}</span> : null}</Link>
            <div className="topbar-account">
              <button className="topbar-account-trigger" type="button" aria-haspopup="menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((current) => !current)}>
                <span className="topbar-account-avatar" style={mode === "portal" ? { backgroundColor: brandAccent } : undefined}>{mode === "admin" ? "SC" : brandMark ?? clientInitials}</span>
                <span className="topbar-account-copy"><strong>{accountName}</strong><small>{accountRole}</small></span>
                <ChevronDown size={14} />
              </button>
              {accountOpen ? <div className="topbar-account-menu" role="menu">
                <div className="topbar-account-menu-head"><strong>{accountName}</strong><span>{accountRole}</span></div>
                <Link href={mode === "admin" ? "/admin/settings" : "/portal/settings"} role="menuitem" onClick={() => setAccountOpen(false)}>{mode === "admin" ? "Workspace settings" : "Account settings"}</Link>
                <SignOutButton variant="menu" />
              </div> : null}
            </div>
          </div>
        </header>
        {isDemo && <DemoBanner />}
        {children}
      </main>
      <CommandPalette mode={mode} />
      <ToastContainer />
    </div>
  );
}
