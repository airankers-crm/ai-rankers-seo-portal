"use client";

type SkeletonProps = {
  width?: string;
  height?: string;
  radius?: string;
  className?: string;
};

export function Skeleton({ width, height = "14px", radius, className = "" }: SkeletonProps) {
  return (
    <span
      className={`skeleton ${className}`}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard({ rows = 3, className = "" }: { rows?: number; className?: string }) {
  return (
    <div className={`skeleton-card-block card ${className}`}>
      <Skeleton width="40%" height="12px" />
      <Skeleton width="55%" height="28px" radius="9px" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} width={`${65 - i * 12}%`} height="11px" />
      ))}
    </div>
  );
}

export function HeroStatsSkeleton() {
  return (
    <section className="hero-stats hero-stats--loading" aria-label="Loading performance highlights">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="hero-stat hero-stat--skeleton">
          <Skeleton width="36px" height="36px" radius="10px" />
          <div className="hero-stat__content">
            <Skeleton width="100px" height="11px" />
            <Skeleton width="70px" height="26px" radius="8px" />
            <Skeleton width="130px" height="10px" />
          </div>
        </div>
      ))}
    </section>
  );
}

export function KpiGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="overview-kpi-grid overview-kpi-grid--loading" aria-label="Loading metrics">
      {Array.from({ length: count }, (_, i) => (
        <article key={i} className="overview-kpi-card card overview-kpi-card--skeleton">
          <div className="overview-kpi-head">
            <Skeleton width="28px" height="28px" radius="8px" />
            <Skeleton width="110px" height="12px" />
          </div>
          <Skeleton width="80px" height="28px" radius="9px" />
          <Skeleton width="140px" height="11px" />
        </article>
      ))}
    </div>
  );
}

export function ChartPanelSkeleton() {
  return (
    <section className="card overview-panel overview-chart-panel overview-chart-panel--skeleton">
      <div className="overview-panel-heading">
        <div>
          <Skeleton width="140px" height="10px" />
          <Skeleton width="260px" height="24px" radius="8px" />
          <Skeleton width="320px" height="12px" />
        </div>
      </div>
      <div className="skeleton-chart-area">
        <div className="skeleton-chart-bars">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="skeleton-chart-bar skeleton" style={{ height: `${30 + Math.sin(i * 1.2) * 40 + 30}%` }} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="skeleton-table">
      <div className="skeleton-table-header">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} width={`${i === 0 ? 180 : 90 + i * 15}px`} height="11px" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="skeleton-table-row">
          <div className="skeleton-table-cell-name">
            <Skeleton width="32px" height="32px" radius="50%" />
            <div>
              <Skeleton width={`${100 + row * 12}px`} height="13px" />
              <Skeleton width="70px" height="10px" />
            </div>
          </div>
          {Array.from({ length: 4 }, (_, col) => (
            <Skeleton key={col} width={`${60 + col * 15}px`} height="11px" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AgencyPulseSkeleton() {
  return (
    <section className="card panel agency-pulse agency-pulse--skeleton" aria-label="Loading workspace pulse">
      <div className="agency-pulse-heading">
        <div>
          <Skeleton width="200px" height="10px" />
          <Skeleton width="180px" height="24px" radius="8px" />
          <Skeleton width="380px" height="12px" />
        </div>
      </div>
      <div className="agency-pulse-grid">
        {Array.from({ length: 4 }, (_, i) => (
          <article key={i} className="agency-pulse-card agency-pulse-card--skeleton">
            <div className="agency-pulse-card-top">
              <Skeleton width="28px" height="28px" radius="8px" />
              <Skeleton width="130px" height="11px" />
            </div>
            <Skeleton width="60px" height="28px" radius="9px" />
            <Skeleton width="90px" height="10px" />
            <Skeleton width="100%" height="4px" radius="2px" />
            <Skeleton width="160px" height="10px" />
          </article>
        ))}
      </div>
    </section>
  );
}

export function PortalOverviewSkeleton() {
  return (
    <div className="content overview-dashboard overview-dashboard--loading">
      <div className="overview-heading">
        <div>
          <Skeleton className="skeleton-eyebrow" width="150px" height="10px" />
          <Skeleton className="skeleton-title" width="340px" height="34px" radius="10px" />
          <Skeleton className="skeleton-copy" width="420px" height="13px" />
        </div>
      </div>
      <HeroStatsSkeleton />
      <KpiGridSkeleton count={6} />
      <div className="overview-main-grid">
        <ChartPanelSkeleton />
        <SkeletonCard rows={2} />
      </div>
    </div>
  );
}

export function FilterBarSkeleton() {
  return (
    <div className="skeleton-filter-bar card" aria-hidden="true">
      <div className="skeleton-filter-bar-row">
        <Skeleton width="28px" height="28px" radius="6px" />
        <Skeleton width="90px" height="14px" />
        <Skeleton width="140px" height="36px" radius="7px" />
        <Skeleton width="140px" height="36px" radius="7px" />
        <Skeleton width="180px" height="36px" radius="7px" />
        <Skeleton width="80px" height="36px" radius="7px" />
      </div>
    </div>
  );
}

export function OperationsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <Skeleton width="130px" height="10px" />
          <Skeleton width="200px" height="30px" radius="9px" />
          <Skeleton width="380px" height="12px" />
        </div>
      </div>
      <FilterBarSkeleton />
      <TableSkeleton rows={rows} />
    </>
  );
}

export function DashboardPageSkeleton({ kpiCount = 6 }: { kpiCount?: number }) {
  return (
    <>
      <div className="overview-heading">
        <div>
          <Skeleton width="150px" height="10px" />
          <Skeleton width="300px" height="30px" radius="9px" />
          <Skeleton width="400px" height="12px" />
        </div>
      </div>
      <KpiGridSkeleton count={kpiCount} />
      <div className="overview-main-grid">
        <ChartPanelSkeleton />
        <SkeletonCard rows={3} />
      </div>
    </>
  );
}

export function DetailPageSkeleton() {
  return (
    <>
      <Skeleton width="130px" height="13px" />
      <div className="page-heading" style={{ marginTop: "12px" }}>
        <div>
          <Skeleton width="100px" height="10px" />
          <Skeleton width="260px" height="34px" radius="10px" />
          <Skeleton width="440px" height="12px" />
        </div>
      </div>
      <div className="dashboard-grid setup-first-grid" style={{ marginTop: "24px" }}>
        <SkeletonCard rows={6} className="skeleton-panel" />
        <SkeletonCard rows={5} className="skeleton-panel" />
      </div>
    </>
  );
}

export function FormPageSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <Skeleton width="110px" height="10px" />
          <Skeleton width="180px" height="30px" radius="9px" />
          <Skeleton width="320px" height="12px" />
        </div>
      </div>
      <div className="card" style={{ padding: "28px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <Skeleton width={`${80 + i * 15}px`} height="11px" />
            <Skeleton width="100%" height="40px" radius="7px" />
          </div>
        ))}
        <Skeleton width="120px" height="40px" radius="7px" />
      </div>
    </>
  );
}

export function ReportDetailSkeleton() {
  return (
    <>
      <div className="overview-heading">
        <div>
          <Skeleton width="100px" height="10px" />
          <Skeleton width="320px" height="34px" radius="10px" />
          <Skeleton width="200px" height="13px" />
        </div>
      </div>
      <KpiGridSkeleton count={4} />
      <div className="overview-main-grid">
        <ChartPanelSkeleton />
        <SkeletonCard rows={4} />
      </div>
      <div className="overview-main-grid">
        <SkeletonCard rows={3} />
        <SkeletonCard rows={3} />
      </div>
    </>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div className="content admin-dashboard--loading">
      <div className="page-heading">
        <div>
          <Skeleton width="110px" height="10px" />
          <Skeleton width="240px" height="34px" radius="10px" />
          <Skeleton width="420px" height="13px" />
        </div>
      </div>
      <AgencyPulseSkeleton />
      <TableSkeleton rows={4} />
    </div>
  );
}
