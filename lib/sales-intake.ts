export const REPORTING_PACKAGE_OPTIONS = [
  { value: "ALL", label: "Website GSC + Analytics + GBP SEO", website: true, gbp: true },
  { value: "WEBSITE", label: "Website GSC + Analytics", website: true, gbp: false },
  { value: "GBP", label: "GBP SEO only", website: false, gbp: true },
  { value: "GSC", label: "Website GSC only", website: true, gbp: false },
  { value: "ANALYTICS", label: "Analytics only", website: true, gbp: false },
  { value: "CUSTOM", label: "Custom package", website: false, gbp: false },
] as const;

export const GOOGLE_ACCESS_OPTIONS = [
  { value: "NOT_NOW", label: "Not now" },
  { value: "GA4", label: "Google Analytics 4" },
  { value: "GSC", label: "Google Search Console" },
  { value: "GBP", label: "Google Business Profile" },
  { value: "ALL", label: "All Google services" },
] as const;

export const SALES_TEAM_OPTIONS = [
  { value: "SALES", label: "Sales" },
  { value: "CLIENT_SUCCESS", label: "Client success" },
  { value: "SEO", label: "SEO delivery" },
  { value: "LOCAL_SEARCH", label: "Local search" },
  { value: "ANALYTICS", label: "Analytics and reporting" },
] as const;

export const US_STATE_OPTIONS = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
] as const;

export const CANADA_PROVINCE_OPTIONS = [
  ["AB", "Alberta"], ["BC", "British Columbia"], ["MB", "Manitoba"], ["NB", "New Brunswick"], ["NL", "Newfoundland and Labrador"], ["NS", "Nova Scotia"], ["NT", "Northwest Territories"], ["NU", "Nunavut"], ["ON", "Ontario"], ["PE", "Prince Edward Island"], ["QC", "Quebec"], ["SK", "Saskatchewan"], ["YT", "Yukon"],
] as const;

const COUNTRY_CODES = [
  "AF", "AL", "DZ", "AS", "AD", "AO", "AI", "AQ", "AG", "AR", "AM", "AW", "AU", "AT", "AZ", "BS", "BH", "BD", "BB", "BY", "BE", "BZ", "BJ", "BM", "BT", "BO", "BQ", "BA", "BW", "BV", "BR", "IO", "BN", "BG", "BF", "BI", "CV", "KH", "CM", "CA", "KY", "CF", "TD", "CL", "CN", "CX", "CC", "CO", "KM", "CG", "CD", "CK", "CR", "CI", "HR", "CU", "CW", "CY", "CZ", "DK", "DJ", "DM", "DO", "EC", "EG", "SV", "GQ", "ER", "EE", "SZ", "ET", "FK", "FO", "FJ", "FI", "FR", "GF", "PF", "TF", "GA", "GM", "GE", "DE", "GH", "GI", "GR", "GL", "GD", "GP", "GU", "GT", "GG", "GN", "GW", "GY", "HT", "HM", "VA", "HN", "HK", "HU", "IS", "IN", "ID", "IR", "IQ", "IE", "IM", "IL", "IT", "JM", "JP", "JE", "JO", "KZ", "KE", "KI", "KP", "KR", "KW", "KG", "LA", "LV", "LB", "LS", "LR", "LY", "LI", "LT", "LU", "MO", "MG", "MW", "MY", "MV", "ML", "MT", "MH", "MQ", "MR", "MU", "YT", "MX", "FM", "MD", "MC", "MN", "ME", "MS", "MA", "MZ", "MM", "NA", "NR", "NP", "NL", "NC", "NZ", "NI", "NE", "NG", "NU", "NF", "MK", "MP", "NO", "OM", "PK", "PW", "PS", "PA", "PG", "PY", "PE", "PH", "PN", "PL", "PT", "PR", "QA", "RE", "RO", "RU", "RW", "BL", "SH", "KN", "LC", "MF", "PM", "VC", "WS", "SM", "ST", "SA", "SN", "RS", "SC", "SL", "SG", "SX", "SK", "SI", "SB", "SO", "ZA", "GS", "SS", "ES", "LK", "SD", "SR", "SJ", "SE", "CH", "SY", "TW", "TJ", "TZ", "TH", "TL", "TG", "TK", "TO", "TT", "TN", "TR", "TM", "TC", "TV", "UG", "UA", "AE", "GB", "US", "UM", "UY", "UZ", "VU", "VE", "VN", "VG", "VI", "WF", "EH", "YE", "ZM", "ZW",
] as const;

const countryDisplayNames = typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

export const COUNTRY_OPTIONS = [...COUNTRY_CODES].map((code) => [code, countryDisplayNames?.of(code) ?? code] as [string, string]).sort((left, right) => left[1].localeCompare(right[1]));

export function isSupportedCountry(value: string) {
  return COUNTRY_CODES.includes(value as (typeof COUNTRY_CODES)[number]);
}

export function getRegionOptions(country: string) {
  if (country === "US") return US_STATE_OPTIONS;
  if (country === "CA") return CANADA_PROVINCE_OPTIONS;
  return [] as readonly (readonly [string, string])[];
}

export function getRegionLabel(country: string) {
  return country === "US" ? "State" : country === "CA" ? "Province / territory" : "State / province / region";
}

export function getRegionPlaceholder(country: string) {
  return country === "US" ? "Choose a state" : country === "CA" ? "Choose a province or territory" : "Enter a state, province, or region";
}

export function getPostalCodePlaceholder(country: string) {
  return country === "US" ? "98101" : country === "CA" ? "M5V 3A8" : "Postal code";
}

export function normalizeRegionValue(country: string, value: string) {
  const trimmed = value.trim();
  return getRegionOptions(country).some(([code]) => code === trimmed.toUpperCase()) ? trimmed.toUpperCase() : trimmed;
}

function isValidRegion(country: string, value: string) {
  const region = value.trim();
  if (!region) return false;
  const options = getRegionOptions(country);
  return options.length ? options.some(([code]) => code === region) : region.length >= 2;
}

function isValidPostalCode(country: string, value: string) {
  const postalCode = value.trim();
  if (country === "US") return /^\d{5}(?:-\d{4})?$/.test(postalCode);
  if (country === "CA") return /^[A-Z]\d[A-Z][ -]?\d[A-Z]\d$/i.test(postalCode);
  return /^[A-Z0-9][A-Z0-9 -]{1,10}[A-Z0-9]$/i.test(postalCode);
}

function getPostalCodeError(country: string) {
  if (country === "US") return "Enter a valid 5-digit or ZIP+4 code.";
  if (country === "CA") return "Enter a valid Canadian postal code, such as M5V 3A8.";
  return "Enter a valid postal code for the selected country.";
}

export const SERVICE_AREA_CITY_SUGGESTIONS: Record<string, string[]> = {
  AL: ["Birmingham", "Montgomery", "Mobile", "Huntsville"], CA: ["Los Angeles", "San Diego", "San Jose", "San Francisco", "Sacramento"], CO: ["Denver", "Colorado Springs", "Aurora", "Fort Collins"], FL: ["Miami", "Orlando", "Tampa", "Jacksonville", "Fort Lauderdale"], GA: ["Atlanta", "Savannah", "Augusta", "Columbus"], IL: ["Chicago", "Aurora", "Rockford", "Naperville"], MA: ["Boston", "Worcester", "Springfield", "Cambridge"], MD: ["Baltimore", "Annapolis", "Frederick", "Rockville"], MI: ["Detroit", "Grand Rapids", "Lansing", "Ann Arbor"], MN: ["Minneapolis", "Saint Paul", "Rochester", "Duluth"], MO: ["St. Louis", "Kansas City", "Springfield", "Columbia"], NC: ["Charlotte", "Raleigh", "Durham", "Wilmington"], NJ: ["Newark", "Jersey City", "Trenton", "Princeton"], NV: ["Las Vegas", "Reno", "Henderson", "North Las Vegas"], NY: ["New York", "Buffalo", "Rochester", "Albany", "Syracuse"], OH: ["Columbus", "Cleveland", "Cincinnati", "Toledo"], OR: ["Portland", "Salem", "Eugene", "Bend"], PA: ["Philadelphia", "Pittsburgh", "Allentown", "Harrisburg"], SC: ["Charleston", "Columbia", "Greenville", "Myrtle Beach"], TN: ["Nashville", "Memphis", "Knoxville", "Chattanooga"], TX: ["Houston", "Dallas", "Austin", "San Antonio", "Fort Worth", "El Paso"], UT: ["Salt Lake City", "Provo", "Ogden", "St. George"], VA: ["Virginia Beach", "Richmond", "Norfolk", "Arlington"], WA: ["Seattle", "Spokane", "Tacoma", "Bellevue", "Everett"], WI: ["Milwaukee", "Madison", "Green Bay", "Kenosha"],
};

export function stateLabel(value: string) {
  return [...US_STATE_OPTIONS, ...CANADA_PROVINCE_OPTIONS].find(([code]) => code === value)?.[1] ?? value;
}

export function formatServiceArea(state: string, cities: string[], country = "US") {
  const cleanCities = cities.map((city) => city.trim()).filter(Boolean);
  const region = getRegionOptions(country).find(([code]) => code === state)?.[1] ?? state;
  return [region, cleanCities.join(", ")].filter(Boolean).join(" — ");
}

export function normalizeServiceAreaCities(value: unknown) {
  const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return [...new Set(values.filter((city): city is string => typeof city === "string").map((city) => city.trim()).filter(Boolean))].slice(0, 20);
}

export const BUSINESS_DAY_OPTIONS = [
  { key: "MON", label: "Monday", shortLabel: "Mon" },
  { key: "TUE", label: "Tuesday", shortLabel: "Tue" },
  { key: "WED", label: "Wednesday", shortLabel: "Wed" },
  { key: "THU", label: "Thursday", shortLabel: "Thu" },
  { key: "FRI", label: "Friday", shortLabel: "Fri" },
  { key: "SAT", label: "Saturday", shortLabel: "Sat" },
  { key: "SUN", label: "Sunday", shortLabel: "Sun" },
] as const;

export type BusinessDayKey = (typeof BUSINESS_DAY_OPTIONS)[number]["key"];
export type BusinessHoursMode = "SCHEDULE" | "ALWAYS_OPEN" | "BY_APPOINTMENT";
export type BusinessHoursSchedule = Record<BusinessDayKey, { enabled: boolean; open: string; close: string }>;

export function createDefaultBusinessHoursSchedule(): BusinessHoursSchedule {
  return {
    MON: { enabled: true, open: "08:00", close: "18:00" },
    TUE: { enabled: true, open: "08:00", close: "18:00" },
    WED: { enabled: true, open: "08:00", close: "18:00" },
    THU: { enabled: true, open: "08:00", close: "18:00" },
    FRI: { enabled: true, open: "08:00", close: "18:00" },
    SAT: { enabled: false, open: "09:00", close: "14:00" },
    SUN: { enabled: false, open: "09:00", close: "14:00" },
  };
}

export function isBusinessHoursMode(value: unknown): value is BusinessHoursMode {
  return value === "SCHEDULE" || value === "ALWAYS_OPEN" || value === "BY_APPOINTMENT";
}

export function normalizeBusinessHoursSchedule(value: unknown): BusinessHoursSchedule {
  const source = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const defaults = createDefaultBusinessHoursSchedule();
  return Object.fromEntries(BUSINESS_DAY_OPTIONS.map(({ key }) => {
    const candidate = source[key] && typeof source[key] === "object" ? source[key] as Record<string, unknown> : {};
    const open = typeof candidate.open === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(candidate.open) ? candidate.open : defaults[key].open;
    const close = typeof candidate.close === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(candidate.close) ? candidate.close : defaults[key].close;
    return [key, { enabled: candidate.enabled === true, open, close }];
  })) as BusinessHoursSchedule;
}

export function formatBusinessHours(mode: BusinessHoursMode, schedule: BusinessHoursSchedule) {
  if (mode === "ALWAYS_OPEN") return "Open 24 hours";
  if (mode === "BY_APPOINTMENT") return "By appointment";
  return BUSINESS_DAY_OPTIONS.filter(({ key }) => schedule[key].enabled).map(({ shortLabel, key }) => `${shortLabel} ${schedule[key].open}–${schedule[key].close}`).join("; ");
}

export function getBusinessHoursError(mode: BusinessHoursMode, schedule: BusinessHoursSchedule) {
  if (mode !== "SCHEDULE") return "";
  const openDays = BUSINESS_DAY_OPTIONS.filter(({ key }) => schedule[key].enabled);
  if (!openDays.length) return "Choose at least one open day or select By appointment.";
  if (openDays.some(({ key }) => schedule[key].open >= schedule[key].close)) return "Closing time must be later than opening time for every open day.";
  return "";
}

export const REPORT_TIMELINE_OPTIONS = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "BIWEEKLY", label: "Bi-weekly" },
] as const;

export type SalesIntakeFormValues = {
  businessName: string;
  websiteUrl: string;
  contactFirstName: string;
  contactLastName: string;
  contactEmail: string;
  contactJobTitle: string;
  secondaryEmail: string;
  secondaryPhone: string;
  profileLinks: string[];
  reportTimeline: string;
  customServices: string;
  dashboardEmail: string;
  businessPhone: string;
  businessHours: string;
  businessHoursMode: BusinessHoursMode;
  businessHoursSchedule: BusinessHoursSchedule;
  addressLine1: string;
  addressLine2: string;
  addressCity: string;
  addressState: string;
  addressPostalCode: string;
  addressCountry: string;
  serviceArea: string;
  serviceAreaState: string;
  serviceAreaCities: string[];
  timezone: string;
  reportingPackage: string;
  googleAccess: string;
  salesAgentId: string;
  salesAgentName: string;
  salesTeam: string;
  clientNotes: string;
  internalNotes: string;
  consent: boolean;
};

export type SalesIntakeErrors = Partial<Record<keyof SalesIntakeFormValues | "form", string>>;

export function getReportingPackage(value: string) {
  return REPORTING_PACKAGE_OPTIONS.find((option) => option.value === value) ?? REPORTING_PACKAGE_OPTIONS[0];
}

export function isSafeWebsiteUrl(value: string) {
  if (!value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function validateSalesIntake(values: SalesIntakeFormValues): SalesIntakeErrors {
  const errors: SalesIntakeErrors = {};
  const packageDefinition = getReportingPackage(values.reportingPackage);

  if (values.businessName.trim().length < 2) errors.businessName = "Enter the client-facing business name.";
  if (!values.contactFirstName.trim()) errors.contactFirstName = "Enter the primary contact first name.";
  if (!values.contactLastName.trim()) errors.contactLastName = "Enter the primary contact last name.";
  if (!/^\S+@\S+\.\S+$/.test(values.contactEmail.trim())) errors.contactEmail = "Enter a valid client email address.";
  if (values.businessPhone.replace(/\D/g, "").length < 7) errors.businessPhone = "Enter a valid business phone number.";
  const businessHoursError = getBusinessHoursError(values.businessHoursMode, values.businessHoursSchedule);
  if (businessHoursError || !values.businessHours.trim()) errors.businessHours = businessHoursError || "Add the business hours.";
  if (!values.timezone.trim()) errors.timezone = "Choose a reporting timezone.";
  if (!REPORTING_PACKAGE_OPTIONS.some((option) => option.value === values.reportingPackage)) errors.reportingPackage = "Choose a reporting package.";
  if (!GOOGLE_ACCESS_OPTIONS.some((option) => option.value === values.googleAccess)) errors.googleAccess = "Choose a Google access option.";
  if (!SALES_TEAM_OPTIONS.some((option) => option.value === values.salesTeam)) errors.salesTeam = "Choose a team.";
  if (packageDefinition.website && !isSafeWebsiteUrl(values.websiteUrl)) errors.websiteUrl = "Add a safe http or https website URL for website reporting.";
  if (packageDefinition.gbp) {
    if (!isSupportedCountry(values.addressCountry)) errors.addressCountry = "Choose a supported country.";
    if (!values.addressLine1.trim()) errors.addressLine1 = "Add the business street address.";
    if (!values.addressCity.trim()) errors.addressCity = "Add the business city.";
    if (!isValidRegion(values.addressCountry, values.addressState)) errors.addressState = `Enter the business ${getRegionLabel(values.addressCountry).toLowerCase()}.`;
    if (!isValidPostalCode(values.addressCountry, values.addressPostalCode)) errors.addressPostalCode = getPostalCodeError(values.addressCountry);
    if (!isValidRegion(values.addressCountry, values.serviceAreaState)) errors.serviceAreaState = `Enter the service area ${getRegionLabel(values.addressCountry).toLowerCase()}.`;
    if (!values.serviceAreaCities.length) errors.serviceAreaCities = "Add at least one service area city.";
  }
  if (!values.consent) errors.consent = "Confirm that the client provided these details.";

  return errors;
}
