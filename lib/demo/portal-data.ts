import type { WebsiteSeoMetric, WebsiteSeoRow } from "../../components/website-seo-dashboard";
import type { AnalyticsMetric, AnalyticsRow } from "../../components/analytics-dashboard";
import type { GbpMetric, GbpPeriodRow } from "../../components/gbp-performance-dashboard";
import type { PortalGoal } from "../../components/goal-highlights";
import type { ReportListItem } from "../../components/report-center";

export const DEMO_CLIENT = { name: "Tony Roofing", mark: "TR", accent: "#F26B38" };

export const demoWebsiteMetrics: WebsiteSeoMetric[] = [
  { key: "organicTraffic", label: "Organic sessions", value: 8426, previousValue: 7118, format: "INTEGER", source: "GA4", description: "Sessions attributed to organic search in the selected reporting window." },
  { key: "searchClicks", label: "Search clicks", value: 3842, previousValue: 3210, format: "INTEGER", source: "GSC", description: "Search result clicks recorded by Google Search Console." },
  { key: "impressions", label: "Search impressions", value: 124800, previousValue: 100000, format: "INTEGER", source: "GSC", description: "Search results impressions recorded by Google Search Console." },
  { key: "ctr", label: "Search CTR", value: 3.08, previousValue: 3.21, format: "PERCENT", source: "GSC", description: "The percentage of Search Console impressions that became clicks." },
  { key: "position", label: "Average position", value: 14.2, previousValue: 16.8, format: "RANK", source: "GSC", description: "The Search Console average position weighted by impressions." },
  { key: "topTen", label: "Keywords in top 10", value: 68, previousValue: 60, format: "INTEGER", source: "DATAFORSEO", description: "Tracked keywords currently appearing within the first ten organic results." },
];

export const demoWebsiteRows: WebsiteSeoRow[] = [
  { periodStart: "2026-06-01T00:00:00.000Z", periodLabel: "Jun 2026", organicTraffic: 5120, searchClicks: 2180, impressions: 72400, ctr: 3.01, position: 19.4, topTen: 42 },
  { periodStart: "2026-07-01T00:00:00.000Z", periodLabel: "Jul 2026", organicTraffic: 5940, searchClicks: 2540, impressions: 81200, ctr: 3.13, position: 18.1, topTen: 48 },
  { periodStart: "2026-08-01T00:00:00.000Z", periodLabel: "Aug 2026", organicTraffic: 6380, searchClicks: 2810, impressions: 89600, ctr: 3.14, position: 17.3, topTen: 53 },
  { periodStart: "2026-09-01T00:00:00.000Z", periodLabel: "Sep 2026", organicTraffic: 7010, searchClicks: 3020, impressions: 94200, ctr: 3.21, position: 16.8, topTen: 58 },
  { periodStart: "2026-10-01T00:00:00.000Z", periodLabel: "Oct 2026", organicTraffic: 7118, searchClicks: 3210, impressions: 100000, ctr: 3.21, position: 16.8, topTen: 60 },
  { periodStart: "2026-11-01T00:00:00.000Z", periodLabel: "Nov 2026", organicTraffic: 8426, searchClicks: 3842, impressions: 124800, ctr: 3.08, position: 14.2, topTen: 68 },
];

export const demoAnalyticsMetrics: AnalyticsMetric[] = [
  { key: "activeUsers", label: "Active users", description: "Unique users who visited the website during the reporting period.", value: 6240, previousValue: 5380, format: "INTEGER", source: "GA4" },
  { key: "eventCount", label: "Event count", description: "The total number of events recorded by Google Analytics 4.", value: 28400, previousValue: 24100, format: "INTEGER", source: "GA4" },
  { key: "keyEvents", label: "Key events", description: "Configured conversion events such as form submissions or phone clicks.", value: 184, previousValue: 156, format: "INTEGER", source: "GA4" },
  { key: "views", label: "Views", description: "Screens and pages viewed across the website.", value: 18920, previousValue: 16400, format: "INTEGER", source: "GA4" },
];

export const demoAnalyticsRows: AnalyticsRow[] = [
  { periodStart: "2026-06-01T00:00:00.000Z", periodLabel: "Jun 2026", activeUsers: 3680, sessions: 4210, organicSessions: 2840, views: 11200, engagedSessions: 2940, engagementRate: 69.8, eventCount: 18200, keyEvents: 98, phoneClicks: 32, formSubmissions: 18, quoteRequests: 12 },
  { periodStart: "2026-07-01T00:00:00.000Z", periodLabel: "Jul 2026", activeUsers: 4120, sessions: 4780, organicSessions: 3220, views: 12800, engagedSessions: 3380, engagementRate: 70.7, eventCount: 20100, keyEvents: 112, phoneClicks: 38, formSubmissions: 22, quoteRequests: 14 },
  { periodStart: "2026-08-01T00:00:00.000Z", periodLabel: "Aug 2026", activeUsers: 4580, sessions: 5240, organicSessions: 3540, views: 14100, engagedSessions: 3720, engagementRate: 71.0, eventCount: 22400, keyEvents: 128, phoneClicks: 42, formSubmissions: 26, quoteRequests: 16 },
  { periodStart: "2026-09-01T00:00:00.000Z", periodLabel: "Sep 2026", activeUsers: 4940, sessions: 5680, organicSessions: 3840, views: 15400, engagedSessions: 4060, engagementRate: 71.5, eventCount: 24100, keyEvents: 142, phoneClicks: 48, formSubmissions: 30, quoteRequests: 18 },
  { periodStart: "2026-10-01T00:00:00.000Z", periodLabel: "Oct 2026", activeUsers: 5380, sessions: 6120, organicSessions: 4180, views: 16400, engagedSessions: 4420, engagementRate: 72.2, eventCount: 24100, keyEvents: 156, phoneClicks: 52, formSubmissions: 34, quoteRequests: 20 },
  { periodStart: "2026-11-01T00:00:00.000Z", periodLabel: "Nov 2026", activeUsers: 6240, sessions: 7180, organicSessions: 4920, views: 18920, engagedSessions: 5240, engagementRate: 73.0, eventCount: 28400, keyEvents: 184, phoneClicks: 62, formSubmissions: 42, quoteRequests: 24 },
];

export const demoGbpMetrics: GbpMetric[] = [
  { key: "views", label: "Profile views", value: 4280, previousValue: 3640, source: "GBP", description: "Total views of the Google Business Profile listing." },
  { key: "calls", label: "Call clicks", value: 142, previousValue: 118, source: "GBP", description: "Phone call button taps from the profile." },
  { key: "clicks", label: "Website clicks", value: 386, previousValue: 310, source: "GBP", description: "Clicks to the website from the Business Profile." },
  { key: "directions", label: "Direction requests", value: 94, previousValue: 78, source: "GBP", description: "Requests for driving directions to the business." },
  { key: "reviews", label: "Reviews received", value: 12, previousValue: 8, source: "GBP", description: "New reviews received during the reporting period." },
];

export const demoGbpRows: GbpPeriodRow[] = [
  { periodStart: "2026-06-01T00:00:00.000Z", periodLabel: "Jun 2026", views: 2480, calls: 82, clicks: 198, directions: 48, reviews: 4 },
  { periodStart: "2026-07-01T00:00:00.000Z", periodLabel: "Jul 2026", views: 2810, calls: 94, clicks: 224, directions: 56, reviews: 6 },
  { periodStart: "2026-08-01T00:00:00.000Z", periodLabel: "Aug 2026", views: 3120, calls: 102, clicks: 256, directions: 62, reviews: 8 },
  { periodStart: "2026-09-01T00:00:00.000Z", periodLabel: "Sep 2026", views: 3420, calls: 110, clicks: 284, directions: 70, reviews: 6 },
  { periodStart: "2026-10-01T00:00:00.000Z", periodLabel: "Oct 2026", views: 3640, calls: 118, clicks: 310, directions: 78, reviews: 8 },
  { periodStart: "2026-11-01T00:00:00.000Z", periodLabel: "Nov 2026", views: 4280, calls: 142, clicks: 386, directions: 94, reviews: 12 },
];

export const demoGoals: PortalGoal[] = [
  { id: "goal-1", name: "Reach 10,000 organic sessions/month", description: "Grow organic traffic to 10k monthly sessions by Q1 2027.", target: 10000, current: 8426, metricName: "Organic sessions", valueFormat: "INTEGER", condition: "GREATER_THAN_OR_EQUAL", status: "ACTIVE", startDate: "2026-06-01", endDate: "2027-03-31", annotations: [{ id: "ann-1", title: "Service pages launched", body: "Published 12 new optimized service area pages.", happenedAt: "2026-09-15" }] },
  { id: "goal-2", name: "75+ keywords in top 10", description: "Expand top-10 keyword portfolio to 75+.", target: 75, current: 68, metricName: "Keywords in top 10", valueFormat: "INTEGER", condition: "GREATER_THAN_OR_EQUAL", status: "ACTIVE", startDate: "2026-06-01", endDate: "2027-03-31", annotations: [] },
  { id: "goal-3", name: "200+ GBP calls per month", description: "Drive phone call volume from Google Business Profile.", target: 200, current: 142, metricName: "GBP calls", valueFormat: "INTEGER", condition: "GREATER_THAN_OR_EQUAL", status: "ACTIVE", startDate: "2026-06-01", endDate: "2027-06-30", annotations: [{ id: "ann-2", title: "GBP posts campaign started", body: "Weekly GBP posts with seasonal roofing tips.", happenedAt: "2026-10-01" }] },
];

export const demoReportsList: ReportListItem[] = [
  { id: "report-1", title: "October SEO performance report", type: "Monthly SEO Report", service: "Website SEO", kind: "MONTHLY", periodLabel: "October 2026", status: "PUBLISHED", publishedAt: "2026-11-04T10:00:00.000Z", updatedAt: "2026-11-04T10:00:00.000Z", freshness: "PRESENTATION" },
  { id: "report-2", title: "Local visibility snapshot", type: "GBP Ranking Report", service: "GBP performance", kind: "OTHER", periodLabel: "October 2026", status: "PUBLISHED", publishedAt: "2026-11-02T14:30:00.000Z", updatedAt: "2026-11-02T14:30:00.000Z", freshness: "PRESENTATION" },
  { id: "report-3", title: "September SEO performance report", type: "Monthly SEO Report", service: "Website SEO", kind: "MONTHLY", periodLabel: "September 2026", status: "PUBLISHED", publishedAt: "2026-10-05T09:00:00.000Z", updatedAt: "2026-10-05T09:00:00.000Z", freshness: "PRESENTATION" },
  { id: "report-4", title: "Technical cleanup summary", type: "Website Audit", service: "Website SEO", kind: "OTHER", periodLabel: "Q3 2026", status: "PUBLISHED", publishedAt: "2026-10-01T16:00:00.000Z", updatedAt: "2026-10-01T16:00:00.000Z", freshness: "PRESENTATION" },
];

export const demoFeedback = [
  { id: "fb-1", subject: "Can we add a new service area page for Tampa?", body: "We're expanding into Tampa and would like a dedicated landing page for roofing services there.", status: "IN_PROGRESS" as const, createdAt: "2026-11-10T09:30:00.000Z", replies: [{ id: "reply-1", body: "Great idea — we'll draft a Tampa roofing page this week. ETA: Nov 18.", authorName: "Agency team", createdAt: "2026-11-10T14:00:00.000Z" }] },
  { id: "fb-2", subject: "GBP photos need updating", body: "The current photos are from last year. We have new project photos to upload.", status: "COMPLETED" as const, createdAt: "2026-10-22T11:00:00.000Z", replies: [{ id: "reply-2", body: "Photos updated — 8 new project images added to your GBP listing.", authorName: "Agency team", createdAt: "2026-10-24T10:00:00.000Z" }] },
];
