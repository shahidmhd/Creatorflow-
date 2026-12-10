import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { authService } from "../services/auth.service";
import { registerSchema, updateProfileSchema, updateCreatorProfileSchema, updateEditorProfileSchema } from "../validators/auth.validator";
import { success } from "../utils/response";
import { AuthRequest } from "../types";
import { Role } from "@prisma/client";

export const authRoutes = Router();

/** POST /api/v1/auth/register — called from frontend after Supabase signup */
authRoutes.post("/register", validate(registerSchema), async (req, res, next) => {
  try {
    const {
      supabaseId,
      email,
      name,
      username,
      password,
      role,
      phoneNumber,
      upiId,
      earnerType,
      editingSoftware,
      followerTier,
      followerCount,
      socialHandle,
    } = req.body as {
      supabaseId: string;
      email: string;
      name: string;
      username: string;
      password?: string;
      role: "CREATOR" | "EDITOR";
      phoneNumber?: string;
      upiId?: string;
      earnerType?: "EDITOR" | "UGC_CREATOR";
      editingSoftware?: string[];
      followerTier?: string;
      followerCount?: number | null;
      socialHandle?: string;
    };
    const user = await authService.getOrCreateUser(
      supabaseId,
      email,
      name,
      username,
      role as Role,
      password,
      { phoneNumber, upiId, earnerType, editingSoftware, followerTier, followerCount, socialHandle }
    );
    success(res, user, 201);
  } catch (err) { next(err); }
});

/** POST /api/v1/auth/login — authenticates username/email and password against database */
authRoutes.post("/login", async (req, res, next) => {
  try {
    const { username, email, password } = req.body as { username?: string; email?: string; password?: string };
    const identifier = (username || email || "").trim();
    if (!identifier || !password) {
      res.status(422).json({ success: false, error: "Username or work email and password are required" });
      return;
    }
    const user = await authService.login(identifier, password);
    success(res, {
      token: "creatorflow_token_" + user.id,
      user: {
        id: user.id,
        supabaseId: user.supabaseId,
        email: user.email,
        name: user.name,
        username: user.username,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (err) { next(err); }
});

/** GET /api/v1/auth/me */
authRoutes.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await authService.getUser((req as AuthRequest).user.id);
    success(res, user);
  } catch (err) { next(err); }
});

/** PATCH /api/v1/auth/me */
authRoutes.patch("/me", authenticate, validate(updateProfileSchema), async (req, res, next) => {
  try {
    const user = await authService.updateProfile(
      (req as AuthRequest).user.id,
      req.body as { name?: string; avatarUrl?: string | null; phoneNumber?: string }
    );
    success(res, user);
  } catch (err) { next(err); }
});

/** PATCH /api/v1/auth/profile/creator */
authRoutes.patch("/profile/creator", authenticate, validate(updateCreatorProfileSchema), async (req, res, next) => {
  try {
    const profile = await authService.updateCreatorProfile((req as AuthRequest).user.id, req.body as { bio?: string; website?: string; socialLinks?: object });
    success(res, profile);
  } catch (err) { next(err); }
});

/** PATCH /api/v1/auth/profile/editor */
authRoutes.patch("/profile/editor", authenticate, validate(updateEditorProfileSchema), async (req, res, next) => {
  try {
    const profile = await authService.updateEditorProfile(
      (req as AuthRequest).user.id,
      req.body as {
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
    );
    success(res, profile);
  } catch (err) { next(err); }
});
