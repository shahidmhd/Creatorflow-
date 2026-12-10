import { z } from "zod";

export const registerSchema = z.object({
  supabaseId: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(2).max(80),
  username: z.string().regex(/^[A-Za-z0-9_]{3,30}$/, "Username must be 3–30 chars: letters, numbers, underscores"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["CREATOR", "EDITOR"]),
  phoneNumber: z.string().trim().min(6).max(25).optional().or(z.literal("")),
  upiId: z.string().trim().min(3).max(100).optional().or(z.literal("")),
  earnerType: z.enum(["EDITOR", "UGC_CREATOR"]).optional(),
  editingSoftware: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  followerTier: z.string().trim().max(60).optional().or(z.literal("")),
  followerCount: z.coerce.number().int().nonnegative().max(100000000).nullable().optional(),
  socialHandle: z.string().trim().max(250).optional().or(z.literal("")),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  avatarUrl: z.string().url("Please enter a valid image URL").nullable().optional().or(z.literal("")),
  phoneNumber: z.string().trim().max(25).optional().or(z.literal("")),
});

export const updateCreatorProfileSchema = z.object({
  bio: z.string().max(500).optional(),
  website: z.string().url().optional().or(z.literal("")),
  socialLinks: z.record(z.string()).optional(),
});

export const updateEditorProfileSchema = z.object({
  bio: z.string().max(500).optional(),
  upiId: z.string().trim().max(100).optional().or(z.literal("")),
  phoneNumber: z.string().trim().max(25).optional().or(z.literal("")),
  earnerType: z.enum(["EDITOR", "UGC_CREATOR"]).optional(),
  editingSoftware: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  followerTier: z.string().trim().max(60).optional().or(z.literal("")),
  followerCount: z.coerce.number().int().nonnegative().max(100000000).nullable().optional(),
  skills: z.array(z.string()).optional(),
  portfolio: z.record(z.unknown()).optional(),
  socialLinks: z.record(z.string()).optional(),
});
