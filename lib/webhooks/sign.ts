import { createHmac } from "node:crypto";

export function signPayload(secret: string, timestamp: number, body: string) {
  const message = `${timestamp}.${body}`;
  return createHmac("sha256", secret).update(message).digest("hex");
}
