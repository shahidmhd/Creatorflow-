-- CreateEnum
CREATE TYPE "BrandRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "BrandCallBooking" (
    "id" UUID NOT NULL,
    "contactType" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "workEmail" TEXT NOT NULL,
    "phoneCountryCode" TEXT NOT NULL DEFAULT '+91',
    "phoneNumber" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "companyWebsite" TEXT NOT NULL,
    "businessCategory" TEXT NOT NULL,
    "targetPlatforms" TEXT NOT NULL,
    "monthlyBudget" TEXT NOT NULL,
    "hasExistingContent" TEXT NOT NULL,
    "launchTimeline" TEXT NOT NULL,
    "notes" TEXT,
    "status" "BrandRequestStatus" NOT NULL DEFAULT 'PENDING',
    "adminNotes" TEXT,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandCallBooking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BrandCallBooking_workEmail_idx" ON "BrandCallBooking"("workEmail");

-- CreateIndex
CREATE INDEX "BrandCallBooking_status_createdAt_idx" ON "BrandCallBooking"("status", "createdAt");

