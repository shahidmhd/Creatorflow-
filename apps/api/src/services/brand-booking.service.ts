import { BrandRequestStatus } from "@prisma/client";
import { prisma } from "../repositories/prisma";
import { ConflictError, NotFoundError } from "../errors";
import { auditLogService } from "./audit-log.service";

export interface CreateBrandBookingInput {
  contactType: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  phoneCountryCode: string;
  phoneNumber: string;
  companyName?: string;
  companyWebsite?: string;
  businessCategory?: string;
  targetPlatforms?: string;
  monthlyBudget?: string;
  hasExistingContent?: string;
  launchTimeline?: string;
  notes?: string;
}

export const brandBookingService = {
  async create(input: CreateBrandBookingInput) {
    const normalizedEmail = input.workEmail.trim().toLowerCase();
    const fallbackContactName = `${input.firstName.trim()} ${input.lastName.trim()}`.trim();

    // Prevent duplicate pending or already-approved booking for the same work email
    const existingActive = await prisma.brandCallBooking.findFirst({
      where: {
        workEmail: normalizedEmail,
        status: { in: [BrandRequestStatus.PENDING, BrandRequestStatus.APPROVED] },
      },
      orderBy: { createdAt: "desc" },
    });

    if (existingActive) {
      if (existingActive.status === BrandRequestStatus.APPROVED) {
        throw new ConflictError(
          "This work email is already approved. Please use the Create Account or Sign In option."
        );
      }
      throw new ConflictError(
        "A call booking request with this work email is already pending admin review."
      );
    }

    const booking = await prisma.brandCallBooking.create({
      data: {
        contactType: input.contactType.trim(),
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        workEmail: normalizedEmail,
        phoneCountryCode: input.phoneCountryCode.trim() || "+91",
        phoneNumber: input.phoneNumber.trim(),
        companyName: input.companyName?.trim() || fallbackContactName,
        companyWebsite: input.companyWebsite?.trim() || "",
        businessCategory: input.businessCategory?.trim() || input.contactType.trim(),
        targetPlatforms: input.targetPlatforms?.trim() || "",
        monthlyBudget: input.monthlyBudget?.trim() || "",
        hasExistingContent: input.hasExistingContent?.trim() || "",
        launchTimeline: input.launchTimeline?.trim() || "",
        notes: input.notes?.trim() || null,
      },
    });

    await auditLogService.log(
      null,
      "BRAND_CALL_BOOKED",
      "BrandCallBooking",
      booking.id,
      null,
      { workEmail: booking.workEmail, companyName: booking.companyName, status: booking.status }
    );

    return booking;
  },

  async checkEmailStatus(rawEmail: string) {
    const normalizedEmail = rawEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      return { status: "NOT_FOUND" as const, alreadyRegistered: false };
    }

    const [latestBooking, existingUser] = await Promise.all([
      prisma.brandCallBooking.findFirst({
        where: { workEmail: normalizedEmail },
        orderBy: { createdAt: "desc" },
        select: { status: true, companyName: true },
      }),
      prisma.user.findFirst({
        where: { email: { equals: normalizedEmail, mode: "insensitive" } },
        select: { id: true, role: true },
      }),
    ]);

    return {
      status: latestBooking?.status ?? ("NOT_FOUND" as const),
      alreadyRegistered: Boolean(existingUser),
      companyName: latestBooking?.status === BrandRequestStatus.APPROVED ? latestBooking.companyName : undefined,
    };
  },

  async listForAdmin(params: { page?: number; limit?: number; status?: string; search?: string }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 50));
    const search = params.search?.trim();
    const statusFilter =
      params.status && params.status !== "ALL" ? (params.status as BrandRequestStatus) : undefined;

    const where = {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: "insensitive" as const } },
              { lastName: { contains: search, mode: "insensitive" as const } },
              { workEmail: { contains: search, mode: "insensitive" as const } },
              { companyName: { contains: search, mode: "insensitive" as const } },
              { phoneNumber: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [bookings, total, groupedCounts] = await Promise.all([
      prisma.brandCallBooking.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.brandCallBooking.count({ where }),
      prisma.brandCallBooking.groupBy({
        by: ["status"],
        _count: true,
      }),
    ]);

    const emails = Array.from(new Set(bookings.map((b) => b.workEmail.toLowerCase())));
    const existingUsers = emails.length
      ? await prisma.user.findMany({
          where: { email: { in: emails, mode: "insensitive" } },
          select: { id: true, email: true, username: true, isActive: true, createdAt: true },
        })
      : [];

    const userByEmail = new Map(existingUsers.map((u) => [u.email.toLowerCase(), u]));

    const enriched = bookings.map((b) => {
      const user = userByEmail.get(b.workEmail.toLowerCase()) ?? null;
      return {
        ...b,
        accountCreated: Boolean(user),
        registeredUser: user,
      };
    });

    const summary = {
      total: groupedCounts.reduce((acc, g) => acc + g._count, 0),
      pending: groupedCounts.find((g) => g.status === BrandRequestStatus.PENDING)?._count ?? 0,
      approved: groupedCounts.find((g) => g.status === BrandRequestStatus.APPROVED)?._count ?? 0,
      rejected: groupedCounts.find((g) => g.status === BrandRequestStatus.REJECTED)?._count ?? 0,
    };

    return { bookings: enriched, total, page, limit, summary };
  },

  async review(id: string, adminId: string, status: "APPROVED" | "REJECTED", adminNotes?: string) {
    const existing = await prisma.brandCallBooking.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Brand call booking");

    const updated = await prisma.brandCallBooking.update({
      where: { id },
      data: {
        status,
        adminNotes: adminNotes?.trim() || existing.adminNotes,
        reviewedById: adminId,
        reviewedAt: new Date(),
      },
    });

    await auditLogService.log(
      adminId,
      status === "APPROVED" ? "BRAND_BOOKING_APPROVED" : "BRAND_BOOKING_REJECTED",
      "BrandCallBooking",
      id,
      { status: existing.status },
      { status, adminNotes: updated.adminNotes ?? null }
    );

    return updated;
  },
};
