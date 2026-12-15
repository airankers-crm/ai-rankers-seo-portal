import type { DemoActivity, DemoClient, DemoMetric, DemoReport } from "./types";

export const demoClient: DemoClient = {
  id: "tony-roofing",
  businessName: "Tony Roofing",
  initials: "TR",
  services: ["Website SEO", "GBP SEO"],
  status: "Active",
  lastPublished: "Nov 4, 2026",
};

export const demoClients: DemoClient[] = [demoClient];

export const demoMetrics: Record<string, DemoMetric> = {
  organicTraffic: {
    id: "ga4-organic-sessions",
    label: "Organic traffic",
    value: 8426,
    source: "GA4",
    history: [
      { label: "Jun", value: 5120 }, { label: "Jul", value: 5940 }, { label: "Aug", value: 6380 },
      { label: "Sep", value: 7010 }, { label: "Oct", value: 7118 }, { label: "Nov", value: 8426 },
    ],
  },
  searchClicks: { id: "gsc-clicks", label: "Search clicks", value: 3820, source: "GSC", history: [{ label: "Jun", value: 2100 }, { label: "Jul", value: 2480 }, { label: "Aug", value: 2740 }, { label: "Sep", value: 3010 }, { label: "Oct", value: 3190 }, { label: "Nov", value: 3820 }] },
  impressions: { id: "gsc-impressions", label: "Search impressions", value: 124800, source: "GSC", history: [{ label: "Jun", value: 68000 }, { label: "Jul", value: 78200 }, { label: "Aug", value: 86400 }, { label: "Sep", value: 95100 }, { label: "Oct", value: 100000 }, { label: "Nov", value: 124800 }] },
  searchCtr: { id: "gsc-ctr", label: "Search CTR", value: 3.06, source: "GSC", history: [{ label: "Oct", value: 3.19 }, { label: "Nov", value: 3.06 }] },
  averagePosition: { id: "gsc-position", label: "Average position", value: 14.2, source: "GSC", history: [{ label: "Oct", value: 16.8 }, { label: "Nov", value: 14.2 }] },
  topTen: { id: "kw-top10", label: "Keywords in top 10", value: 68, source: "DATAFORSEO", history: [{ label: "Jun", value: 42 }, { label: "Jul", value: 48 }, { label: "Aug", value: 52 }, { label: "Sep", value: 56 }, { label: "Oct", value: 60 }, { label: "Nov", value: 68 }] },
  calls: { id: "gbp-calls", label: "GBP calls generated", value: 142, source: "GBP", history: [{ label: "Jun", value: 82 }, { label: "Jul", value: 95 }, { label: "Aug", value: 104 }, { label: "Sep", value: 112 }, { label: "Oct", value: 118 }, { label: "Nov", value: 142 }] },
  gbpViews: { id: "gbp-views", label: "Profile views", value: 4280, source: "GBP", history: [{ label: "Jun", value: 2600 }, { label: "Jul", value: 2980 }, { label: "Aug", value: 3240 }, { label: "Sep", value: 3510 }, { label: "Oct", value: 3640 }, { label: "Nov", value: 4280 }] },
  gbpWebsiteClicks: { id: "gbp-website-clicks", label: "Website clicks", value: 386, source: "GBP", history: [{ label: "Oct", value: 340 }, { label: "Nov", value: 386 }] },
  gbpDirections: { id: "gbp-directions", label: "Direction requests", value: 94, source: "GBP", history: [{ label: "Oct", value: 82 }, { label: "Nov", value: 94 }] },
  gbpReviews: { id: "gbp-reviews", label: "Reviews received", value: 12, source: "GBP", history: [{ label: "Oct", value: 8 }, { label: "Nov", value: 12 }] },
};

export const demoActivities: DemoActivity[] = [
  { id: "activity-1", title: "Service pages optimized", category: "Website SEO", date: "Today", status: "COMPLETED" },
  { id: "activity-2", title: "Review response workflow prepared", category: "GBP SEO", date: "Yesterday", status: "IN_PROGRESS" },
  { id: "activity-3", title: "Internal linking pass completed", category: "Website SEO", date: "Oct 30, 2026", status: "COMPLETED" },
];

export const demoReports: DemoReport[] = [
  { id: "report-1", title: "October SEO performance report", type: "Monthly SEO", period: "October 2026" },
  { id: "report-2", title: "Local visibility snapshot", type: "GBP ranking", period: "October 2026" },
  { id: "report-3", title: "Technical cleanup summary", type: "Website audit", period: "Q4 2026" },
];
