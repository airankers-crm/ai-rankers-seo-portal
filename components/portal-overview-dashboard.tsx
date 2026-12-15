"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BarChart3, CheckCircle2, Download, FileText, Filter, Gauge, ListOrdered, MapPin, MessageCircle, MousePointerClick, Percent, RefreshCw, Search, Sparkles, Star, TrendingUp, X } from "lucide-react";
import { demoClient, demoMetrics, demoReports, formatMetricTrend, getMetricTrend } from "@ai-rankers/core";
import type { DemoMetric, DemoReport } from "@ai-rankers/core";
import { AppShell } from "./app-shell";
import { comparisonOptions, DateRangePicker, getDefaultDateRange, type ComparisonOption, type DateRangeSelection } from "./date-range-picker";
import { PortalFeedback } from "./portal-feedback";
import { TrendChart } from "./trend-chart";
import type { PortalGoal } from "./goal-highlights";
import { PortalHeroStats } from "./portal-hero-stats";
import { PortalWelcomeBanner } from "./portal-welcome-banner";
import { PortalNotifications } from "./portal-notifications";
import { ComparisonPeriodSelector, getComparisonLabel, type ComparisonPeriod } from "./comparison-period-selector";

type PortalMetricSet = { organicTraffic?: DemoMetric; searchClicks?: DemoMetric; impressions?: DemoMetric; searchCtr?: DemoMetric; averagePosition?: DemoMetric; topTen?: DemoMetric; calls?: DemoMetric; gbpViews?: DemoMetric; gbpWebsiteClicks?: DemoMetric; gbpDirections?: DemoMetric; gbpReviews?: DemoMetric };
export type PortalDatabaseData = { businessName: string; brandMark?: string | null; brandAccent?: string; lastUpdated?: string; defaultReportingWindow?: string; metrics: PortalMetricSet; reports: DemoReport[]; goals?: PortalGoal[]; isDemo?: boolean };
type MetricKey = keyof PortalMetricSet;
type FilterState = { source: "All sources" | DemoMetric["source"]; channel: "All channels" | "Organic search" | "Local / GBP" };

const metricLabels: Record<MetricKey, string> = { organicTraffic: "Organic sessions", searchClicks: "Search clicks", impressions: "Search impressions", searchCtr: "Search CTR", averagePosition: "Average position", topTen: "Keywords in top 10", calls: "GBP calls", gbpViews: "Profile views", gbpWebsiteClicks: "Website clicks", gbpDirections: "Direction requests", gbpReviews: "Reviews received" };
const metricMeta: Array<{ key: MetricKey; source: DemoMetric["source"]; channel: FilterState["channel"] }> = [
  { key: "organicTraffic", source: "GA4", channel: "Organic search" },
  { key: "searchClicks", source: "GSC", channel: "Organic search" },
  { key: "impressions", source: "GSC", channel: "Organic search" },
  { key: "searchCtr", source: "GSC", channel: "Organic search" },
  { key: "averagePosition", source: "GSC", channel: "Organic search" },
  { key: "topTen", source: "DATAFORSEO", channel: "Organic search" },
  { key: "calls", source: "GBP", channel: "Local / GBP" },
  { key: "gbpViews", source: "GBP", channel: "Local / GBP" },
  { key: "gbpWebsiteClicks", source: "GBP", channel: "Local / GBP" },
  { key: "gbpDirections", source: "GBP", channel: "Local / GBP" },
  { key: "gbpReviews", source: "GBP", channel: "Local / GBP" },
];

function portalDateRange(window = "6m"): DateRangeSelection {
  const current = getDefaultDateRange();
  const months = window === "3m" ? 3 : window === "12m" ? 12 : 6;
  return { ...current, label: `Last ${months} months`, start: new Date(current.end.getFullYear(), current.end.getMonth() - (months - 1), 1) };
}
function emptyMetric(id: string, label: string, source: DemoMetric["source"]): DemoMetric { return { id, label, value: 0, source, history: [] }; }
function formatMetric(metric: DemoMetric | undefined, compact = false) { if (!metric || !metric.history.length) return "—"; if (metric.id === "gsc-ctr") return `${metric.value.toFixed(1)}%`; if (metric.id === "gsc-position") return metric.value.toFixed(1); return compact ? `${(metric.value / 1000).toFixed(1)}K` : metric.value.toLocaleString(); }
function goalProgress(goal: PortalGoal) { if (goal.current === null || goal.target === 0) return 0; if (goal.condition === "LESS_THAN_OR_EQUAL") return goal.current <= goal.target ? 100 : Math.max(0, Math.min(100, (goal.target / goal.current) * 100)); return Math.max(0, Math.min(100, (goal.current / goal.target) * 100)); }
function formatGoalValue(value: number | null, format: string | null) { if (value === null) return "Awaiting data"; if (format === "PERCENT") return `${value.toFixed(1)}%`; if (format === "CURRENCY") return `$${value.toLocaleString()}`; return value.toLocaleString(); }

function OverviewMetricCard({ metric, tone, icon, compact = false }: { metric: DemoMetric; tone: string; icon: React.ReactNode; compact?: boolean }) {
  const trend = getMetricTrend(metric);
  return <article className="overview-kpi-card card"><div className="overview-kpi-head"><span className={`overview-kpi-icon ${tone}`}>{icon}</span><span className="overview-kpi-label">{metric.label}</span></div><strong className="overview-kpi-value">{formatMetric(metric, compact)}</strong><span className={`overview-kpi-trend ${trend >= 0 ? "positive" : "negative"}`}><TrendingUp size={12} /> {formatMetricTrend(trend)} <small>vs previous period</small></span></article>;
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) { return <label className="overview-filter-field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></label>; }

export function PortalOverviewDashboard({ databaseData }: { databaseData?: PortalDatabaseData }) {
  const [dateRange, setDateRange] = useState<DateRangeSelection>(() => portalDateRange(databaseData?.defaultReportingWindow));
  const [filters, setFilters] = useState<FilterState>({ source: "All sources", channel: "All channels" });
  const [chartKey, setChartKey] = useState<MetricKey>("organicTraffic");
  const [searchQuery, setSearchQuery] = useState("");
  const [comparisonPeriod, setComparisonPeriod] = useState<ComparisonPeriod>("previous_period");
  const [selectedReport, setSelectedReport] = useState<DemoReport | null>(null);
  const reportTriggerRef = useRef<HTMLButtonElement | null>(null);
  const useDemo = !databaseData || databaseData.isDemo;
  const metrics = useDemo ? demoMetrics : {
    organicTraffic: databaseData.metrics.organicTraffic ?? emptyMetric("ga4-organic-sessions", "Organic sessions", "GA4"),
    searchClicks: databaseData.metrics.searchClicks ?? emptyMetric("gsc-clicks", "Search clicks", "GSC"),
    impressions: databaseData.metrics.impressions ?? emptyMetric("gsc-impressions", "Search impressions", "GSC"),
    searchCtr: databaseData.metrics.searchCtr ?? emptyMetric("gsc-ctr", "Search CTR", "GSC"),
    averagePosition: databaseData.metrics.averagePosition ?? emptyMetric("gsc-position", "Average position", "GSC"),
    topTen: databaseData.metrics.topTen ?? emptyMetric("kw-top10", "Keywords in top 10", "DATAFORSEO"),
    calls: databaseData.metrics.calls ?? emptyMetric("gbp-calls", "GBP calls", "GBP"),
    gbpViews: databaseData.metrics.gbpViews ?? emptyMetric("gbp-views", "Profile views", "GBP"),
    gbpWebsiteClicks: databaseData.metrics.gbpWebsiteClicks ?? emptyMetric("gbp-website-clicks", "Website clicks", "GBP"),
    gbpDirections: databaseData.metrics.gbpDirections ?? emptyMetric("gbp-directions", "Direction requests", "GBP"),
    gbpReviews: databaseData.metrics.gbpReviews ?? emptyMetric("gbp-reviews", "Reviews received", "GBP"),
  };
  const reports = useDemo ? demoReports : (databaseData?.reports ?? demoReports);
  const goals = databaseData?.goals ?? [];
  const clientName = useDemo ? demoClient.businessName : (databaseData?.businessName ?? demoClient.businessName);
  const brandMark = useDemo ? "TR" : (databaseData?.brandMark ?? clientName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase());
  const brandAccent = databaseData?.brandAccent ?? "#F26B38";
  const query = searchQuery.trim().toLowerCase();
  const visibleMetricKeys = new Set(metricMeta.filter(({ key, source, channel }) => Boolean(metrics[key]) && (useDemo || Boolean(metrics[key]?.history.length)) && (filters.source === "All sources" || filters.source === source) && (filters.channel === "All channels" || filters.channel === channel) && (!query || `${metricLabels[key]} ${source}`.toLowerCase().includes(query))).map(({ key }) => key));
  const activeChartKey = visibleMetricKeys.has(chartKey) ? chartKey : ([...visibleMetricKeys][0] ?? "organicTraffic");
  const chartMetric = metrics[activeChartKey] ?? metrics.organicTraffic ?? { id: "empty", label: "No data", value: 0, source: "GA4" as const, history: [] };
  const selectedDays = Math.max(1, Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / 86_400_000) + 1);
  const visiblePoints = selectedDays <= 31 ? Math.min(2, chartMetric.history.length) : selectedDays <= 93 ? Math.min(3, chartMetric.history.length) : chartMetric.history.length;
  const chartData = chartMetric.history.slice(-visiblePoints).map((point) => ({ label: point.label, value: point.value }));
  const displayChartData = chartData.length > 0 ? chartData : [{ label: "Start", value: 0 }, { label: "Now", value: 0 }];
  const visibleReports = reports.filter((report) => !query || `${report.title} ${report.type} ${report.period}`.toLowerCase().includes(query));
  const hasReportingData = Object.values(metrics).some((metric) => Boolean(metric?.history.length));
  const hasGbpReportingData = [metrics.calls, metrics.gbpViews, metrics.gbpWebsiteClicks, metrics.gbpDirections, metrics.gbpReviews].some((metric) => Boolean(metric?.history.length));
  const trafficTrend = metrics.organicTraffic ? getMetricTrend(metrics.organicTraffic) : 0;
  const localSignals = [{ label: "Profile views", value: formatMetric(metrics.gbpViews), icon: <MapPin size={14} /> }, { label: "Website clicks", value: formatMetric(metrics.gbpWebsiteClicks), icon: <ArrowRight size={14} /> }, { label: "Direction requests", value: formatMetric(metrics.gbpDirections), icon: <Gauge size={14} /> }];

  function resetFilters() { setDateRange(portalDateRange(databaseData?.defaultReportingWindow)); setFilters({ source: "All sources", channel: "All channels" }); setSearchQuery(""); setComparisonPeriod("previous_period"); }

  return <AppShell mode="portal" clientName={clientName} brandMark={brandMark} brandAccent={brandAccent} activeNav="Overview" isDemo={databaseData?.isDemo}><div className="content overview-dashboard">
    <div className="overview-heading"><div><p className="eyebrow">Client portal / Overview</p><h1>SEO performance overview</h1><p>{clientName} · A clear view of visibility, traffic, and local growth.</p></div></div>
    <PortalHeroStats organicTraffic={metrics.organicTraffic} searchClicks={metrics.searchClicks} topTen={metrics.topTen} lastUpdated={databaseData?.lastUpdated} />
    <PortalWelcomeBanner clientName={clientName} hasMetrics={hasReportingData} hasReports={reports.length > 0} hasGoals={goals.length > 0} />
    <PortalNotifications reports={reports} goals={goals} lastUpdated={databaseData?.lastUpdated} />
    <section className="overview-filter-bar card" aria-label="Overview filters"><div className="overview-filter-title"><Filter size={16} /><strong>Filter report</strong></div><div className="overview-filter-controls"><FilterSelect label="Source" value={filters.source} options={["All sources", "GA4", "GSC", "GBP", "DATAFORSEO"]} onChange={(source) => setFilters((current) => ({ ...current, source: source as FilterState["source"] }))} /><FilterSelect label="Channel" value={filters.channel} options={["All channels", "Organic search", "Local / GBP"]} onChange={(channel) => setFilters((current) => ({ ...current, channel: channel as FilterState["channel"] }))} /><label className="overview-search-field"><Search size={14} /><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search metrics or reports" aria-label="Search metrics or reports" /></label><ComparisonPeriodSelector value={comparisonPeriod} onChange={setComparisonPeriod} /><button className="button overview-reset-button" type="button" onClick={resetFilters}><RefreshCw size={13} /> Reset</button></div></section>
    <section className="overview-status-banner" aria-label="Performance summary"><span className="overview-status-icon"><CheckCircle2 size={20} /></span><div><strong>{!hasReportingData ? "Your reporting dashboard is ready" : trafficTrend >= 0 ? "SEO is moving in the right direction" : "SEO needs attention this period"}</strong><p>{!hasReportingData ? "Published metrics will appear here after the first reporting sync." : trafficTrend >= 0 ? "Your website is gaining visibility, attracting more visitors, and generating more local activity." : "Review the latest performance changes and recommended next steps."}</p></div></section>
    <div className="overview-kpi-grid" id="performance">{visibleMetricKeys.has("organicTraffic") && metrics.organicTraffic && <OverviewMetricCard metric={metrics.organicTraffic} tone="purple" icon={<TrendingUp size={16} />} />}{visibleMetricKeys.has("searchClicks") && metrics.searchClicks && <OverviewMetricCard metric={metrics.searchClicks} tone="teal" icon={<MousePointerClick size={16} />} compact />}{visibleMetricKeys.has("impressions") && metrics.impressions && <OverviewMetricCard metric={metrics.impressions} tone="blue" icon={<Search size={16} />} compact />}{visibleMetricKeys.has("searchCtr") && metrics.searchCtr && <OverviewMetricCard metric={metrics.searchCtr} tone="orange" icon={<Percent size={16} />} />}{visibleMetricKeys.has("averagePosition") && metrics.averagePosition && <OverviewMetricCard metric={metrics.averagePosition} tone="purple" icon={<ListOrdered size={16} />} />}{visibleMetricKeys.has("topTen") && metrics.topTen && <OverviewMetricCard metric={metrics.topTen} tone="orange" icon={<BarChart3 size={16} />} />}{visibleMetricKeys.has("calls") && metrics.calls && <OverviewMetricCard metric={metrics.calls} tone="teal" icon={<MessageCircle size={16} />} />}{visibleMetricKeys.size === 0 && <div className="overview-empty card"><Filter size={16} /><div><strong>No metrics match these filters</strong><p>Choose a broader source or channel to restore the overview.</p></div></div>}</div>
    <div className="overview-main-grid"><section className="card overview-panel overview-chart-panel" aria-labelledby="overview-chart-title"><div className="overview-panel-heading overview-chart-heading"><div><p className="eyebrow">Performance trend</p><h2 id="overview-chart-title">Organic performance overview</h2><p className="overview-panel-description">Visibility and traffic signals across the selected reporting period.</p></div><div className="overview-chart-actions"><label className="overview-chart-date-field"><span>Reporting period</span><DateRangePicker value={dateRange} onApply={setDateRange} /></label><FilterSelect label="Compare" value={dateRange.compare} options={[...comparisonOptions]} onChange={(compare) => setDateRange((current) => ({ ...current, compare: compare as ComparisonOption }))} /><a href="/portal/website-seo" className="overview-text-link">View details <ArrowRight size={13} /></a></div></div><div className="overview-tabs" role="tablist" aria-label="Performance metrics">{(["organicTraffic", "searchClicks", "impressions", "searchCtr", "averagePosition", "topTen"] as MetricKey[]).filter((key) => visibleMetricKeys.has(key)).map((key) => <button key={key} className={activeChartKey === key ? "active" : ""} type="button" role="tab" aria-selected={activeChartKey === key} onClick={() => setChartKey(key)}>{metricLabels[key]}</button>)}</div><TrendChart data={displayChartData} metricLabel={metricLabels[activeChartKey]} /><p className="overview-chart-note">{dateRange.label} · {comparisonPeriod === "none" ? "No comparison selected" : getComparisonLabel(comparisonPeriod)}{!hasReportingData ? " · Awaiting first sync" : ""}</p></section><section className="card overview-panel" id="goals" aria-labelledby="overview-goals-title"><div className="overview-panel-heading"><div><p className="eyebrow">Targets and progress</p><h2 id="overview-goals-title">Goals</h2></div><span className="overview-text-link">Current goals</span></div>{goals.length === 0 ? <div className="overview-empty"><Sparkles size={16} /><div><strong>No goals published</strong><p>Your team will publish goals here when they are ready.</p></div></div> : <div className="overview-goal-list">{goals.slice(0, 2).map((goal) => { const progress = goalProgress(goal); return <div className="overview-goal" key={goal.id}><div className="overview-goal-heading"><span className="overview-goal-icon"><Sparkles size={15} /></span><div><strong>{goal.name}</strong><small>Current: {formatGoalValue(goal.current, goal.valueFormat)} <span>|</span> Target: {formatGoalValue(goal.target, goal.valueFormat)}</small></div><b>{Math.round(progress)}%</b></div><div className="overview-progress-track"><span style={{ width: `${progress}%` }} /></div></div>; })}</div>}</section></div>
    <div className="overview-main-grid overview-secondary-grid"><section className="card overview-panel" id="gbp" aria-labelledby="local-visibility-title"><div className="overview-panel-heading"><div><p className="eyebrow">Google Business Profile</p><h2 id="local-visibility-title">Local visibility</h2></div><a href="/portal/gbp" className="overview-text-link">View full report <ArrowRight size={13} /></a></div><div className="local-signal-grid">{localSignals.map((signal) => <div className="local-signal" key={signal.label}><span>{signal.icon}</span><strong>{signal.value}</strong><small>{signal.label}</small></div>)}</div><div className="local-visibility-footer"><span><span className="status-dot" /> {hasGbpReportingData ? "Published GBP activity signals" : "Awaiting GBP activity signals"}</span><a href="/portal/gbp">Open GBP details <ArrowRight size={12} /></a></div></section><section className="card overview-panel" aria-labelledby="review-activity-title"><div className="overview-panel-heading"><div><p className="eyebrow">Reputation movement</p><h2 id="review-activity-title">Review activity</h2></div><a href="/portal/gbp" className="overview-text-link">View insights <ArrowRight size={13} /></a></div><div className="review-activity-summary"><span className="review-activity-icon"><Star size={17} /></span><div><strong>{formatMetric(metrics.gbpReviews)} reviews received</strong><p>{hasGbpReportingData ? "Published review volume from Google Business Profile reporting." : "Review volume will appear after GBP reporting data is published."}</p></div></div><div className="review-activity-note"><CheckCircle2 size={14} /><span>Sentiment analysis will appear when review text is published for analysis.</span></div></section></div>
    <div className="overview-main-grid overview-bottom-grid overview-reports-only"><section className="card overview-panel" id="reports" aria-labelledby="overview-reports-title"><div className="overview-panel-heading"><div><p className="eyebrow">Published client reports</p><h2 id="overview-reports-title">Reports and next steps</h2></div><Link href="/portal/reports" className="overview-text-link">View all reports <ArrowRight size={13} /></Link></div><div className="overview-list">{visibleReports.length > 0 ? visibleReports.slice(0, 3).map((report) => <button type="button" className="overview-report-row" key={report.id} onClick={(event) => { reportTriggerRef.current = event.currentTarget; setSelectedReport(report); }} aria-label={`Preview ${report.title}`}><span className="overview-list-icon report"><FileText size={14} /></span><div><strong>{report.title}</strong><small>{report.type} · {report.period}</small></div><ArrowRight size={14} /></button>) : <div className="overview-empty"><Search size={16} /><div><strong>No matching reports</strong><p>Try a different search.</p></div></div>}</div><Link className="button primary overview-reports-button" href="/portal/reports">Open detailed reports <ArrowRight size={14} /></Link></section></div>
    <PortalFeedback pagePath="/portal" pageLabel="Portal overview" context={{ dateRange: dateRange.label, source: filters.source, channel: filters.channel }} />
  </div>{selectedReport && <ReportPreview report={selectedReport} onClose={() => { setSelectedReport(null); reportTriggerRef.current?.focus(); }} />}</AppShell>;
}

function ReportPreview({ report, onClose }: { report: DemoReport; onClose: () => void }) { const closeButtonRef = useRef<HTMLButtonElement | null>(null); useEffect(() => { const previousOverflow = document.body.style.overflow; document.body.style.overflow = "hidden"; closeButtonRef.current?.focus(); const handleKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; document.addEventListener("keydown", handleKeyDown); return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", handleKeyDown); }; }, [onClose]); return <div className="modal-backdrop" role="presentation" onClick={onClose}><section className="report-modal" role="dialog" aria-modal="true" aria-labelledby="report-preview-title" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><p className="eyebrow">Client report</p><h2 id="report-preview-title">{report.title}</h2><p>{report.type} · {report.period}</p></div><button ref={closeButtonRef} type="button" className="icon-button" aria-label="Close report preview" onClick={onClose}><X size={16} /></button></div><div className="report-preview-note"><CheckCircle2 size={16} /><div><strong>Published report</strong><p>Reporting-period metrics and client-visible work.</p></div></div><div className="report-preview-grid"><div><span>Report type</span><strong>{report.type}</strong></div><div><span>Reporting period</span><strong>{report.period}</strong></div><div><span>Workspace</span><strong>Client portal</strong></div></div><div className="modal-actions"><button type="button" className="button" onClick={onClose}>Close</button><button type="button" className="button primary" onClick={() => window.print()}><Download size={14} /> Print report</button></div></section></div>; }
