import { NextResponse } from "next/server";
import { captureException } from "./sentry";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handler = (...args: any[]) => Promise<NextResponse> | NextResponse;

export function withErrorHandler<T extends Handler>(handler: T): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await handler(...args);
    } catch (error) {
      const request = args[0] as Request | undefined;
      captureException(error, {
        url: request?.url,
        method: request?.method,
      });
      return NextResponse.json(
        { error: "An unexpected error occurred." },
        { status: 500 },
      );
    }
  }) as T;
}
