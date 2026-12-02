import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("next/server", () => {
  class MockNextRequest {
    headers: Map<string, string>;
    nextUrl: { pathname: string };
    constructor(url: string, init?: { headers?: Record<string, string> }) {
      this.headers = new Map(Object.entries(init?.headers ?? {}));
      this.nextUrl = { pathname: new URL(url).pathname };
    }
  }
  return {
    NextRequest: MockNextRequest,
    NextResponse: {
      json(body: unknown, init?: { status?: number; headers?: Record<string, string> }) {
        return { body, status: init?.status ?? 200, headers: init?.headers ?? {} };
      },
    },
  };
});

import { checkRateLimit } from "../lib/security/rate-limit";
import { NextRequest } from "next/server";

function makeRequest(ip = "1.2.3.4"): NextRequest {
  return new NextRequest("http://localhost:3000/api/test", {
    headers: { "x-forwarded-for": ip },
  }) as unknown as NextRequest;
}

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("allows requests under the limit", () => {
    const req = makeRequest("10.0.0.1");
    expect(checkRateLimit(req, { max: 5, key: "test-allow" })).toBeNull();
  });

  it("blocks after exceeding the limit", () => {
    for (let i = 0; i < 3; i++) {
      checkRateLimit(makeRequest("10.0.0.2"), { max: 3, key: "test-block" });
    }
    const result = checkRateLimit(makeRequest("10.0.0.2"), { max: 3, key: "test-block" });
    expect(result).not.toBeNull();
    expect((result as any).status).toBe(429);
  });

  it("resets after the window expires", () => {
    for (let i = 0; i < 3; i++) {
      checkRateLimit(makeRequest("10.0.0.3"), { max: 3, windowMs: 1000, key: "test-reset" });
    }
    vi.advanceTimersByTime(1500);
    expect(checkRateLimit(makeRequest("10.0.0.3"), { max: 3, windowMs: 1000, key: "test-reset" })).toBeNull();
  });
});
