ALTER TABLE "Client" ADD COLUMN "salesAgentId" TEXT;

CREATE INDEX "Client_salesAgentId_idx" ON "Client"("salesAgentId");

ALTER TABLE "Client"
ADD CONSTRAINT "Client_salesAgentId_fkey"
FOREIGN KEY ("salesAgentId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "Client" AS client
SET "salesAgentId" = submission."salesOwnerId"
FROM "SalesIntakeSubmission" AS submission
JOIN "User" AS agent ON agent."id" = submission."salesOwnerId"
WHERE submission."createdClientId" = client."id"
  AND client."salesAgentId" IS NULL;

UPDATE "Client" AS client
SET "salesAgentId" = entry."actorId"
FROM "AuditLog" AS entry
JOIN "User" AS agent ON agent."id" = entry."actorId"
WHERE entry."clientId" = client."id"
  AND entry."action" = 'CLIENT_CREATED'
  AND client."salesAgentId" IS NULL;
