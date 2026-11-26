ALTER TABLE "SalesIntakeSubmission"
ADD COLUMN "salesTeam" TEXT NOT NULL DEFAULT 'SALES',
ADD COLUMN "salesAgentName" TEXT,
ADD COLUMN "addressLine1" TEXT,
ADD COLUMN "addressLine2" TEXT,
ADD COLUMN "addressCity" TEXT,
ADD COLUMN "addressState" TEXT,
ADD COLUMN "addressPostalCode" TEXT,
ADD COLUMN "addressCountry" TEXT NOT NULL DEFAULT 'US',
ADD COLUMN "serviceAreaState" TEXT,
ADD COLUMN "serviceAreaCities" TEXT,
ADD COLUMN "clientNotes" TEXT;

ALTER TABLE "Client"
ADD COLUMN "addressLine1" TEXT,
ADD COLUMN "addressLine2" TEXT,
ADD COLUMN "addressCity" TEXT,
ADD COLUMN "addressState" TEXT,
ADD COLUMN "addressPostalCode" TEXT,
ADD COLUMN "addressCountry" TEXT NOT NULL DEFAULT 'US',
ADD COLUMN "serviceAreaState" TEXT,
ADD COLUMN "serviceAreaCities" TEXT;
