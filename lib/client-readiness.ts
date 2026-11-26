export type ClientPortalReadinessInput = {
  businessName?: string | null;
  contactEmail?: string | null;
  websiteUrl?: string | null;
  serviceArea?: string | null;
  businessPhone?: string | null;
  businessHours?: string | null;
  timezone?: string | null;
  brandMark?: string | null;
  hasWebsiteSeo?: boolean;
  hasAnalytics?: boolean;
  hasGbpSeo?: boolean;
};

export type ClientPortalReadinessItem = {
  key: string;
  label: string;
  complete: boolean;
  required: boolean;
  detail: string;
};

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function hasText(value: string | null | undefined) {
  return Boolean(value?.trim());
}

function isValidEmail(value: string | null | undefined) {
  return Boolean(value && EMAIL_PATTERN.test(value.trim()));
}

function isValidHttpUrl(value: string | null | undefined) {
  if (!value?.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getClientPortalReadiness(input: ClientPortalReadinessInput) {
  const websiteReportingEnabled = Boolean(input.hasWebsiteSeo || input.hasAnalytics);
  const gbpReportingEnabled = Boolean(input.hasGbpSeo);
  const hasReportingService = Boolean(input.hasWebsiteSeo || input.hasAnalytics || input.hasGbpSeo);

  const items: ClientPortalReadinessItem[] = [
    {
      key: "businessName",
      label: "Business name",
      complete: hasText(input.businessName),
      required: true,
      detail: "The name shown across the client portal.",
    },
    {
      key: "contactEmail",
      label: "Primary contact email",
      complete: isValidEmail(input.contactEmail),
      required: true,
      detail: "Used for the first secure client invitation.",
    },
    {
      key: "timezone",
      label: "Reporting timezone",
      complete: hasText(input.timezone),
      required: true,
      detail: "Keeps reporting periods and dates consistent.",
    },
    {
      key: "reportingServices",
      label: "Reporting services",
      complete: hasReportingService,
      required: true,
      detail: "Select at least one service before the portal is released.",
    },
    {
      key: "websiteUrl",
      label: "Website URL",
      complete: !websiteReportingEnabled || isValidHttpUrl(input.websiteUrl),
      required: websiteReportingEnabled,
      detail: websiteReportingEnabled ? "Required for Website GSC or Analytics reporting." : "Only required when website reporting is enabled.",
    },
    {
      key: "serviceArea",
      label: "Service area",
      complete: !gbpReportingEnabled || hasText(input.serviceArea),
      required: gbpReportingEnabled,
      detail: gbpReportingEnabled ? "Required for GBP reporting context." : "Only required when GBP SEO is enabled.",
    },
    {
      key: "businessPhone",
      label: "Business phone",
      complete: hasText(input.businessPhone),
      required: false,
      detail: "Recommended for the client-facing business profile.",
    },
    {
      key: "businessHours",
      label: "Business hours",
      complete: hasText(input.businessHours),
      required: false,
      detail: "Recommended for local-search context and client trust.",
    },
    {
      key: "brandMark",
      label: "Brand mark",
      complete: hasText(input.brandMark),
      required: false,
      detail: "Optional; the portal can use an initials fallback.",
    },
  ];

  const requiredItems = items.filter((item) => item.required);
  const recommendedItems = items.filter((item) => !item.required);
  const missing = requiredItems.filter((item) => !item.complete).map((item) => item.label);

  return {
    ready: missing.length === 0,
    missing,
    items,
    requiredItems,
    recommendedItems,
  };
}
