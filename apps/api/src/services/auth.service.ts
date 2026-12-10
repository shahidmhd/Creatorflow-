import { prisma } from "../repositories/prisma";
import { NotFoundError, ConflictError, ForbiddenError } from "../errors";
import { BrandRequestStatus, EarnerType, Role } from "@prisma/client";
import { auditLogService } from "./audit-log.service";

export const authService = {
  async getOrCreateUser(
    supabaseId: string,
    email: string,
    name: string,
    username: string,
    role: Role,
    password?: string,
    extras?: {
      phoneNumber?: string;
      upiId?: string;
      earnerType?: "EDITOR" | "UGC_CREATOR";
      editingSoftware?: string[];
      followerTier?: string;
      followerCount?: number | null;
      socialHandle?: string;
    }
  ) {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { supabaseId } });
    if (existing) return existing;

    // Brands (CREATOR) can only create an account after admin approves their call-booking work email
    let approvedWebsite: string | undefined;
    let bookingPhone: string | undefined;
    if (role === Role.CREATOR) {
      const booking = await prisma.brandCallBooking.findFirst({
        where: { workEmail: normalizedEmail },
        orderBy: { createdAt: "desc" },
      });

      if (!booking) {
        throw new ForbiddenError(
          "This work email has not been approved yet. Please book a call first and wait for admin approval."
        );
      }
      if (booking.status === BrandRequestStatus.PENDING) {
        throw new ForbiddenError(
          "Your call booking is pending admin approval. Once approved, you can create your Brand account with this work email."
        );
      }
      if (booking.status === BrandRequestStatus.REJECTED) {
        throw new ForbiddenError(
          "Your brand onboarding request was not approved. Please book a new call or contact support."
        );
      }
      approvedWebsite = booking.companyWebsite;
      bookingPhone = `${booking.phoneCountryCode} ${booking.phoneNumber}`.trim();
    }

    // Check username uniqueness
    const takenUsername = await prisma.user.findUnique({ where: { username } });
    if (takenUsername) throw new ConflictError("Username is already taken");

    const takenEmail = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });
    if (takenEmail) throw new ConflictError("Email is already registered");

    const cleanPhone = extras?.phoneNumber?.trim() || bookingPhone || undefined;
    const cleanUpi = extras?.upiId?.trim() || undefined;

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          supabaseId,
          email: normalizedEmail,
          name,
          username,
          role,
          passwordHash: password,
          phoneNumber: cleanPhone,
        },
      });

      // Create role-specific profile
      if (role === Role.CREATOR) {
        await tx.creatorProfile.create({
          data: {
            userId: newUser.id,
            ...(approvedWebsite ? { website: approvedWebsite } : {}),
          },
        });
      } else if (role === Role.EDITOR) {
        const cleanSoftware = (extras?.editingSoftware ?? [])
          .map((s) => s.trim())
          .filter(Boolean);
        const earnerType =
          extras?.earnerType === "UGC_CREATOR" ? EarnerType.UGC_CREATOR : EarnerType.EDITOR;
        const cleanHandle = extras?.socialHandle?.trim();
        const derivedFollowerTier =
          extras?.followerTier?.trim() ||
          (typeof extras?.followerCount === "number"
            ? extras.followerCount >= 1000
              ? "ABOVE_1000"
              : "BELOW_1000"
            : undefined);
        const socialLinks = cleanHandle
          ? {
              primary: cleanHandle,
              ...(cleanHandle.toLowerCase().includes("youtube") || cleanHandle.toLowerCase().includes("youtu.be")
                ? { youtube: cleanHandle }
                : cleanHandle.toLowerCase().includes("tiktok")
                ? { tiktok: cleanHandle }
                : { instagram: cleanHandle }),
            }
          : undefined;

        await tx.editorProfile.create({
          data: {
            userId: newUser.id,
            earnerType,
            ...(cleanUpi ? { upiId: cleanUpi } : {}),
            ...(cleanSoftware.length ? { editingSoftware: cleanSoftware, skills: cleanSoftware } : {}),
            ...(derivedFollowerTier ? { followerTier: derivedFollowerTier } : {}),
            ...(typeof extras?.followerCount === "number" ? { followerCount: extras.followerCount } : {}),
            ...(socialLinks ? { socialLinks } : {}),
          },
        });
      }

      return newUser;
    });

    await auditLogService.log(user.id, "USER_REGISTERED", "User", user.id, null, { role });
    return user;
  },

  async login(usernameOrEmail: string, password: string) {
    const identifier = usernameOrEmail.trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: identifier },
          { email: { equals: identifier, mode: "insensitive" } },
        ],
      },
    });

    if (!user) {
      throw new NotFoundError("No account found with this username or email");
    }

    if (!user.isActive) {
      throw new ConflictError("This account is suspended");
    }

    if (user.role === Role.CREATOR) {
      const booking = await prisma.brandCallBooking.findFirst({
        where: { workEmail: user.email.toLowerCase() },
        orderBy: { createdAt: "desc" },
      });
      if (booking && booking.status !== BrandRequestStatus.APPROVED) {
        throw new ForbiddenError("Your brand work email is not currently approved for login.");
      }
    }

    if (!user.passwordHash || user.passwordHash !== password) {
      throw new ConflictError("Incorrect password");
    }

    return user;
  },

  async getUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { creatorProfile: true, editorProfile: true },
    });
    if (!user) throw new NotFoundError("User");
    return user;
  },

  async updateProfile(userId: string, data: { name?: string; avatarUrl?: string | null; phoneNumber?: string }) {
    const cleanData = {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl?.trim() || null } : {}),
      ...(data.phoneNumber !== undefined ? { phoneNumber: data.phoneNumber.trim() || null } : {}),
    };
    const user = await prisma.user.update({
      where: { id: userId },
      data: cleanData,
    });
    await auditLogService.log(userId, "PROFILE_UPDATED", "User", userId, null, cleanData);
    return user;
  },

  async updateCreatorProfile(userId: string, data: { bio?: string; website?: string; socialLinks?: object }) {
    const profile = await prisma.creatorProfile.upsert({
      where: { userId },
      update: data,
      create: {
        userId,
        ...data,
      },
    });
    return profile;
  },

  async updateEditorProfile(
    userId: string,
    data: {
      bio?: string;
      upiId?: string;
      phoneNumber?: string;
      earnerType?: "EDITOR" | "UGC_CREATOR";
      editingSoftware?: string[];
      followerTier?: string;
      followerCount?: number | null;
      skills?: string[];
      portfolio?: object;
      socialLinks?: object;
    }
  ) {
    const { phoneNumber, upiId, earnerType, editingSoftware, followerTier, followerCount, ...rest } = data;
    if (phoneNumber !== undefined) {
      await prisma.user.update({
        where: { id: userId },
        data: { phoneNumber: phoneNumber.trim() || null },
      });
    }
    const cleanSoftware =
      editingSoftware !== undefined
        ? editingSoftware.map((s) => s.trim()).filter(Boolean)
        : undefined;
    const profilePayload = {
      ...rest,
      ...(upiId !== undefined ? { upiId: upiId.trim() || null } : {}),
      ...(earnerType !== undefined
        ? { earnerType: earnerType === "UGC_CREATOR" ? EarnerType.UGC_CREATOR : EarnerType.EDITOR }
        : {}),
      ...(cleanSoftware !== undefined ? { editingSoftware: cleanSoftware } : {}),
      ...(followerTier !== undefined ? { followerTier: followerTier.trim() || null } : {}),
      ...(followerCount !== undefined ? { followerCount } : {}),
    };
    const profile = await prisma.editorProfile.upsert({
      where: { userId },
      create: {
        userId,
        ...profilePayload,
      },
      update: profilePayload,
    });
    return profile;
  },
};
