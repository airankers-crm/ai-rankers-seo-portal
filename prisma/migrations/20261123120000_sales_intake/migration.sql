-- CreateEnum
CREATE TYPE "SalesIntakeStatus" AS ENUM ('PENDING_REVIEW', 'NEEDS_INFORMATION', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "GoogleAccessRequest" AS ENUM ('NOT_NOW', 'GA4', 'GSC', 'GBP', 'ALL');

-- CreateTable
CREATE TABLE "SalesIntakeSubmission" (
    "id" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "contactFirstName" TEXT NOT NULL,
    "contactLastName" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactJobTitle" TEXT,
    "businessPhone" TEXT NOT NULL,
    "businessHours" TEXT NOT NULL,
    "serviceArea" TEXT,
    "timezone" TEXT NOT NULL,
    "reportingPackage" TEXT NOT NULL,
    "googleAccess" "GoogleAccessRequest" NOT NULL DEFAULT 'NOT_NOW',
    "internalNotes" TEXT,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "salesOwnerId" TEXT NOT NULL,
    "status" "SalesIntakeStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewedById" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdClientId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesIntakeSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SalesIntakeSubmission_createdClientId_key" ON "SalesIntakeSubmission"("createdClientId");

-- CreateIndex
CREATE INDEX "SalesIntakeSubmission_status_createdAt_idx" ON "SalesIntakeSubmission"("status", "createdAt");

-- CreateIndex
CREATE INDEX "SalesIntakeSubmission_salesOwnerId_createdAt_idx" ON "SalesIntakeSubmission"("salesOwnerId", "createdAt");

-- CreateIndex
CREATE INDEX "SalesIntakeSubmission_contactEmail_status_idx" ON "SalesIntakeSubmission"("contactEmail", "status");
