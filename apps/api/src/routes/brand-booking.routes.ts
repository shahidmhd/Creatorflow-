import { Router } from "express";
import { validate } from "../middleware/validate";
import { createBrandBookingSchema } from "../validators/brand-booking.validator";
import { brandBookingService } from "../services/brand-booking.service";
import { success } from "../utils/response";

export const brandBookingRoutes = Router();

/** POST /api/v1/brand-bookings — public 2-tab brand call booking submission */
brandBookingRoutes.post("/", validate(createBrandBookingSchema), async (req, res, next) => {
  try {
    const booking = await brandBookingService.create(req.body);
    success(res, booking, 201);
  } catch (err) {
    next(err);
  }
});

/** GET /api/v1/brand-bookings/status?email=... — check if work email is approved */
brandBookingRoutes.get("/status", async (req, res, next) => {
  try {
    const email = String(req.query.email ?? "").trim();
    const result = await brandBookingService.checkEmailStatus(email);
    success(res, result);
  } catch (err) {
    next(err);
  }
});
