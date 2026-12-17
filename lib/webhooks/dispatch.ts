import { prisma } from "@ai-rankers/db";
import { decryptSecret } from "../security/encryption";
import { signPayload } from "./sign";

const MAX_ATTEMPTS = 5;
const BACKOFF_BASE_MS = 30_000;
const AUTO_DISABLE_THRESHOLD = 15;
const DELIVERY_TIMEOUT_MS = 10_000;
const LOOKBACK_MINUTES = 60;

export async function processWebhookOutbox() {
  const endpoints = await prisma.webhookEndpoint.findMany({
    where: { active: true },
    select: { id: true, url: true, encryptedSecret: true, events: true, clientId: true, createdAt: true },
  });

  if (endpoints.length === 0) return { dispatched: 0 };

  const lookbackSince = new Date(Date.now() - LOOKBACK_MINUTES * 60_000);

  let dispatched = 0;

  for (const endpoint of endpoints) {
    const auditLogs = await prisma.auditLog.findMany({
      where: {
        action: { in: endpoint.events },
        createdAt: { gte: lookbackSince > endpoint.createdAt ? lookbackSince : endpoint.createdAt },
        ...(endpoint.clientId ? { clientId: endpoint.clientId } : {}),
        deliveries: { none: { endpointId: endpoint.id } },
      },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: { id: true, action: true, entityType: true, entityId: true, clientId: true, createdAt: true },
    });

    for (const log of auditLogs) {
      try {
        await prisma.webhookDelivery.create({
          data: {
            endpointId: endpoint.id,
            auditLogId: log.id,
            event: log.action,
            status: "PENDING",
            nextAttemptAt: new Date(),
          },
        });
        dispatched++;
      } catch {
        // unique constraint violated — already queued
      }
    }
  }

  return { dispatched };
}

export async function deliverPendingWebhooks() {
  const deliveries = await prisma.webhookDelivery.findMany({
    where: {
      status: { in: ["PENDING", "RETRYING"] },
      nextAttemptAt: { lte: new Date() },
      attempts: { lt: MAX_ATTEMPTS },
    },
    include: {
      endpoint: { select: { id: true, url: true, encryptedSecret: true, active: true, consecutiveFailures: true } },
      auditLog: { select: { action: true, entityType: true, entityId: true, clientId: true, createdAt: true } },
    },
    take: 100,
    orderBy: { nextAttemptAt: "asc" },
  });

  let succeeded = 0;
  let failed = 0;

  for (const delivery of deliveries) {
    if (!delivery.endpoint.active) continue;

    const payload = JSON.stringify({
      event: delivery.auditLog.action,
      entityType: delivery.auditLog.entityType,
      entityId: delivery.auditLog.entityId,
      clientId: delivery.auditLog.clientId,
      occurredAt: delivery.auditLog.createdAt.toISOString(),
      deliveryId: delivery.id,
    });

    const timestamp = Math.floor(Date.now() / 1000);
    let secret: string;
    try {
      secret = decryptSecret(delivery.endpoint.encryptedSecret);
    } catch {
      await prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: { status: "FAILED", error: "Failed to decrypt endpoint secret", attempts: { increment: 1 } },
      });
      failed++;
      continue;
    }

    const signature = signPayload(secret, timestamp, payload);

    try {
      const response = await fetch(delivery.endpoint.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Signature": `t=${timestamp},v1=${signature}`,
          "X-Webhook-Event": delivery.auditLog.action,
          "X-Webhook-Delivery": delivery.id,
        },
        body: payload,
        redirect: "manual",
        signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
      });

      const responseBody = await response.text().catch(() => "").then((t) => t.slice(0, 1024));

      if (response.ok) {
        await prisma.$transaction([
          prisma.webhookDelivery.update({
            where: { id: delivery.id },
            data: { status: "SUCCESS", responseStatus: response.status, responseBody, attempts: { increment: 1 } },
          }),
          prisma.webhookEndpoint.update({
            where: { id: delivery.endpoint.id },
            data: { consecutiveFailures: 0 },
          }),
        ]);
        succeeded++;
      } else {
        await handleFailure(delivery, response.status, responseBody);
        failed++;
      }
    } catch (error) {
      await handleFailure(delivery, null, error instanceof Error ? error.message : "Unknown error");
      failed++;
    }
  }

  return { succeeded, failed };
}

async function handleFailure(
  delivery: { id: string; attempts: number; endpoint: { id: string; consecutiveFailures: number } },
  responseStatus: number | null,
  errorMessage: string,
) {
  const nextAttempt = delivery.attempts + 1;
  const isExhausted = nextAttempt >= MAX_ATTEMPTS;
  const newConsecutiveFailures = delivery.endpoint.consecutiveFailures + 1;
  const shouldDisable = newConsecutiveFailures >= AUTO_DISABLE_THRESHOLD;

  await prisma.$transaction([
    prisma.webhookDelivery.update({
      where: { id: delivery.id },
      data: {
        status: isExhausted ? "FAILED" : "RETRYING",
        responseStatus,
        responseBody: typeof errorMessage === "string" ? errorMessage.slice(0, 1024) : null,
        error: typeof errorMessage === "string" ? errorMessage.slice(0, 512) : null,
        attempts: { increment: 1 },
        nextAttemptAt: isExhausted ? null : new Date(Date.now() + BACKOFF_BASE_MS * Math.pow(2, nextAttempt)),
      },
    }),
    prisma.webhookEndpoint.update({
      where: { id: delivery.endpoint.id },
      data: {
        consecutiveFailures: { increment: 1 },
        ...(shouldDisable ? { active: false } : {}),
      },
    }),
  ]);
}

export async function sendTestPing(endpointId: string) {
  const endpoint = await prisma.webhookEndpoint.findUniqueOrThrow({
    where: { id: endpointId },
    select: { url: true, encryptedSecret: true },
  });

  const payload = JSON.stringify({ event: "ping", deliveryId: `test_${Date.now()}` });
  const timestamp = Math.floor(Date.now() / 1000);
  const secret = decryptSecret(endpoint.encryptedSecret);
  const signature = signPayload(secret, timestamp, payload);

  const response = await fetch(endpoint.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Webhook-Signature": `t=${timestamp},v1=${signature}`,
      "X-Webhook-Event": "ping",
      "X-Webhook-Delivery": `test_${Date.now()}`,
    },
    body: payload,
    redirect: "manual",
    signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
  });

  return { status: response.status, ok: response.ok };
}
