-- CreateEnum
CREATE TYPE "Aggregation" AS ENUM ('SUM', 'AVG', 'LAST', 'MAX', 'MIN');

-- CreateEnum
CREATE TYPE "Granularity" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY');

-- AlterTable
ALTER TABLE "Metric" ADD COLUMN "aggregation" "Aggregation" NOT NULL DEFAULT 'LAST',
ADD COLUMN "defaultPeriod" "Granularity" NOT NULL DEFAULT 'MONTHLY',
ADD COLUMN "targetValue" DECIMAL(18,4),
ADD COLUMN "unitLabel" TEXT;

-- AlterTable
ALTER TABLE "DashboardVersion" ADD COLUMN "isBaseline" BOOLEAN NOT NULL DEFAULT false;
