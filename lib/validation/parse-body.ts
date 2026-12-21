import { NextResponse } from "next/server";
import { ZodSchema, ZodError } from "zod";

type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; response: NextResponse };

export async function parseBody<T>(
  request: Request,
  schema: ZodSchema<T>,
): Promise<ParseResult<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 },
      ),
    };
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    const firstIssue = (result.error as ZodError).issues[0];
    const path = firstIssue?.path.join(".") || "body";
    const message = firstIssue?.message || "Validation failed.";
    return {
      success: false,
      response: NextResponse.json(
        { error: `${path}: ${message}` },
        { status: 400 },
      ),
    };
  }

  return { success: true, data: result.data };
}
