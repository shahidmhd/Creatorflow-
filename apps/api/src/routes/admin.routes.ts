import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { requireAdmin } from "../middleware/role";
import { adminService } from "../services/admin.service";
import { auditLogService } from "../services/audit-log.service";
import { brandBookingService } from "../services/brand-booking.service";
import { rewardService } from "../services/reward.service";
import { reviewBrandBookingSchema } from "../validators/brand-booking.validator";
import { AuthRequest } from "../types";
import { success } from "../utils/response";
import { z } from "zod";
import { validate } from "../middleware/validate";

const settingSchema = z.object({ value: z.string().min(1) });
const idSchema = z.object({ id: z.string().uuid() });

export const adminRoutes = Router();

// All admin routes require ADMIN role
adminRoutes.use(authenticate, requireAdmin);

/** GET /api/v1/admin/stats */
adminRoutes.get("/stats", async (_req, res, next) => {
  try {
    const stats = await adminService.getStats();
    success(res, stats);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/users */
adminRoutes.get("/users", async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const role = req.query.role as string | undefined;
    const result = await adminService.getUsers(page, limit, role);
    success(res, result);
  } catch (err) { next(err); }
});

/** POST /api/v1/admin/users/:id/toggle-active */
adminRoutes.post("/users/:id/toggle-active", validate(idSchema, "params"), async (req, res, next) => {
  try {
    const user = await adminService.toggleUserActive(req.params.id);
    success(res, user);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/campaigns */
adminRoutes.get("/campaigns", async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const result = await adminService.getAllCampaigns(page, limit);
    success(res, result);
  } catch (err) { next(err); }
});

const updateCampaignStatusSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "PAUSED", "COMPLETED", "CANCELLED"]),
});

/** PATCH /api/v1/admin/campaigns/:id/status */
adminRoutes.patch("/campaigns/:id/status", validate(idSchema, "params"), validate(updateCampaignStatusSchema), async (req, res, next) => {
  try {
    const { status } = req.body as { status: any };
    const campaign = await adminService.updateCampaignStatus(req.params.id, status);
    success(res, campaign);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/rewards */
adminRoutes.get("/rewards", async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);
    const result = await adminService.getAllRewards(page, limit);
    success(res, result);
  } catch (err) { next(err); }
});

const markPaidSchema = z.object({
  payoutReference: z.string().trim().max(120).optional().or(z.literal("")),
});

/** POST /api/v1/admin/rewards/:id/mark-paid — Admin marks editor reward paid manually via UPI */
adminRoutes.post(
  "/rewards/:id/mark-paid",
  validate(idSchema, "params"),
  validate(markPaidSchema),
  async (req, res, next) => {
    try {
      const { payoutReference } = req.body as { payoutReference?: string };
      const adminId = (req as AuthRequest).user.id;
      const updated = await rewardService.markPaidByAdmin(req.params.id, adminId, payoutReference);
      success(res, updated);
    } catch (err) { next(err); }
  }
);

/** GET /api/v1/admin/revenue — platform fee revenue and breakdown */
adminRoutes.get("/revenue", async (req, res, next) => {
  try {
    const timeframe = (req.query.timeframe as string) || "monthly";
    const data = await adminService.getRevenueAnalytics(timeframe);
    success(res, data);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/settings */
adminRoutes.get("/settings", async (_req, res, next) => {
  try {
    const settings = await adminService.getAllSettings();
    success(res, settings);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/settings/:key */
adminRoutes.get("/settings/:key", async (req, res, next) => {
  try {
    const value = await adminService.getSetting(req.params.key);
    success(res, { key: req.params.key, value });
  } catch (err) { next(err); }
});

/** PUT /api/v1/admin/settings/:key */
adminRoutes.put("/settings/:key", validate(settingSchema), async (req, res, next) => {
  try {
    const setting = await adminService.setSetting(req.params.key, (req.body as { value: string }).value);
    success(res, setting);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/reports */
adminRoutes.get("/reports", async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const result = await adminService.getReports(page, limit);
    success(res, result);
  } catch (err) { next(err); }
});

/** POST /api/v1/admin/reports/:id/resolve */
adminRoutes.post("/reports/:id/resolve", validate(idSchema, "params"), async (req, res, next) => {
  try {
    const report = await adminService.resolveReport(req.params.id);
    success(res, report);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/audit-logs */
adminRoutes.get("/audit-logs", async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);
    const entity = req.query.entity as string | undefined;
    const result = await auditLogService.findAll({ entity, page, limit });
    success(res, result);
  } catch (err) { next(err); }
});

/** GET /api/v1/admin/brand-bookings */
adminRoutes.get("/brand-bookings", async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);
    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;
    const result = await brandBookingService.listForAdmin({ page, limit, status, search });
    success(res, result);
  } catch (err) { next(err); }
});

/** PATCH /api/v1/admin/brand-bookings/:id/review */
adminRoutes.patch(
  "/brand-bookings/:id/review",
  validate(idSchema, "params"),
  validate(reviewBrandBookingSchema),
  async (req, res, next) => {
    try {
      const { status, adminNotes } = req.body as { status: "APPROVED" | "REJECTED"; adminNotes?: string };
      const adminId = (req as AuthRequest).user.id;
      const booking = await brandBookingService.review(req.params.id, adminId, status, adminNotes);
      success(res, booking);
    } catch (err) { next(err); }
  }
);
