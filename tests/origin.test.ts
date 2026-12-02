import { describe, expect, it, vi, beforeEach } from "vitest";
import { isSameOriginRequest } from "../lib/security/origin";

function makeRequest(url: string, headers: Record<string, string> = {}): Request {
  return {
    url,
    headers: { get: (key: string) => headers[key.toLowerCase()] ?? null } as any,
  } as Request;
}

describe("isSameOriginRequest", () => {
  beforeEach(() => {
    vi.stubEnv("APP_ORIGIN", "https://app.theairankers.com");
  });

  it("accepts matching origin header", () => {
    const req = makeRequest("https://app.theairankers.com/api/test", {
      origin: "https://app.theairankers.com",
    });
    expect(isSameOriginRequest(req)).toBe(true);
  });

  it("rejects mismatched origin header", () => {
    const req = makeRequest("https://app.theairankers.com/api/test", {
      origin: "https://evil.com",
    });
    expect(isSameOriginRequest(req)).toBe(false);
  });

  it("falls back to referer when no origin", () => {
    const req = makeRequest("https://app.theairankers.com/api/test", {
      referer: "https://app.theairankers.com/portal",
    });
    expect(isSameOriginRequest(req)).toBe(true);
  });

  it("rejects when neither origin nor referer present", () => {
    const req = makeRequest("https://app.theairankers.com/api/test");
    expect(isSameOriginRequest(req)).toBe(false);
  });
});
