import { z } from "zod";

export const createBrandBookingSchema = z.object({
  contactType: z.string().trim().min(2, "Please select what describes you").max(80),
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  workEmail: z.string().trim().email("Please enter a valid work email").transform((v) => v.toLowerCase()),
  phoneCountryCode: z.string().trim().min(1).max(10).default("+91"),
  phoneNumber: z.string().trim().min(6, "Please enter a valid phone number").max(25),
  companyName: z.string().trim().max(120).optional().or(z.literal("")),
  companyWebsite: z.string().trim().max(200).optional().or(z.literal("")),
  businessCategory: z.string().trim().max(80).optional().or(z.literal("")),
  targetPlatforms: z.string().trim().max(80).optional().or(z.literal("")),
  monthlyBudget: z.string().trim().max(80).optional().or(z.literal("")),
  hasExistingContent: z.string().trim().max(120).optional().or(z.literal("")),
  launchTimeline: z.string().trim().max(80).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const reviewBrandBookingSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  adminNotes: z.string().trim().max(500).optional().or(z.literal("")),
});
