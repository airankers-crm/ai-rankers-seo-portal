import { describe, expect, it } from "vitest";
import { COUNTRY_OPTIONS, createDefaultBusinessHoursSchedule, getRegionOptions, getRegionPlaceholder, validateSalesIntake, type SalesIntakeFormValues } from "../lib/sales-intake";

function makeValues(overrides: Partial<SalesIntakeFormValues> = {}): SalesIntakeFormValues {
  return {
    businessName: "Example Business",
    websiteUrl: "https://example.com",
    contactFirstName: "Alex",
    contactLastName: "Client",
    contactEmail: "alex@example.com",
    contactJobTitle: "Owner",
    businessPhone: "+1 555 555 5555",
    businessHours: "Mon 08:00–18:00",
    businessHoursMode: "SCHEDULE",
    businessHoursSchedule: createDefaultBusinessHoursSchedule(),
    addressLine1: "1 Main Street",
    addressLine2: "",
    addressCity: "Toronto",
    addressState: "ON",
    addressPostalCode: "M5V 3A8",
    addressCountry: "CA",
    serviceArea: "ON — Toronto",
    serviceAreaState: "ON",
    serviceAreaCities: ["Toronto"],
    timezone: "America/Toronto",
    reportingPackage: "ALL",
    googleAccess: "NOT_NOW",
    secondaryEmail: "",
    secondaryPhone: "",
    profileLinks: [],
    reportTimeline: "MONTHLY",
    customServices: "",
    dashboardEmail: "",
    salesAgentId: "",
    salesAgentName: "",
    salesTeam: "SALES",
    clientNotes: "",
    internalNotes: "",
    consent: true,
    ...overrides,
  };
}

describe("global client intake locations", () => {
  it("includes Canada and a full country selector", () => {
    expect(COUNTRY_OPTIONS.some(([code, label]) => code === "CA" && label === "Canada")).toBe(true);
    expect(COUNTRY_OPTIONS.some(([code, label]) => code === "JP" && label === "Japan")).toBe(true);
    expect(getRegionOptions("CA")).toContainEqual(["ON", "Ontario"]);
    expect(getRegionPlaceholder("CA")).toBe("Choose a province or territory");
  });

  it("validates Canadian provinces and postal codes", () => {
    const errors = validateSalesIntake(makeValues());
    expect(errors.addressCountry).toBeUndefined();
    expect(errors.addressState).toBeUndefined();
    expect(errors.addressPostalCode).toBeUndefined();
    expect(errors.serviceAreaState).toBeUndefined();
  });

  it("allows a client to type a region for countries without a preset list", () => {
    const errors = validateSalesIntake(makeValues({ addressCountry: "GB", addressState: "England", addressPostalCode: "SW1A 1AA", serviceAreaState: "England" }));
    expect(errors.addressCountry).toBeUndefined();
    expect(errors.addressState).toBeUndefined();
    expect(errors.addressPostalCode).toBeUndefined();
    expect(errors.serviceAreaState).toBeUndefined();
  });
});
