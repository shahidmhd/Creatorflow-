import { z } from "zod";

export const createBrandBookingSchema = z.object({
  contactType: z.string().trim().min(2, "Please select what describes you").max(80),
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  workEmail: z.string().trim().email("Please enter a valid work email").transform((v) => v.toLowerCase()),
  phoneCountryCode: z.string().trim().min(1).max(10).default("+91"),
  phoneNumber: z.string().trim().min(6, "Please enter a valid phone number").max(25),
  companyName: z.string().trim().min(1, "Company name is required").max(120),
  companyWebsite: z.string().trim().min(3, "Company website is required").max(200),
  businessCategory: z.string().trim().min(2, "Please select a business category").max(80),
  targetPlatforms: z.string().trim().min(2, "Please select target platforms").max(80),
  monthlyBudget: z.string().trim().min(2, "Please select a monthly budget").max(80),
  hasExistingContent: z.string().trim().min(2, "Please select an option").max(120),
  launchTimeline: z.string().trim().min(2, "Please select a launch timeline").max(80),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const reviewBrandBookingSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  adminNotes: z.string().trim().max(500).optional().or(z.literal("")),
});
