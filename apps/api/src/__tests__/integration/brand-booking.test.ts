import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { app } from "../../app";
import { prisma } from "../../repositories/prisma";

describe("Brand Call Booking & Approved Onboarding Integration Tests", () => {
  const testEmail = "test_brand_booking_flow@acmetest.io";
  const unbookedEmail = "never_booked@acmetest.io";
  let adminId: string;
  let adminToken: string;
  let editorId: string;
  let editorToken: string;
  let bookingId: string;

  async function cleanup() {
    if (bookingId) {
      await prisma.auditLog.deleteMany({
        where: { entity: "BrandCallBooking", entityId: bookingId },
      });
    }
    await prisma.auditLog.deleteMany({
      where: {
        actor: { email: { in: [testEmail, "test_bb_admin@acmetest.io", "test_bb_editor@acmetest.io"] } },
      },
    });
    await prisma.wallet.deleteMany({
      where: { user: { email: { in: [testEmail, "test_bb_admin@acmetest.io", "test_bb_editor@acmetest.io"] } } },
    });
    await prisma.creatorProfile.deleteMany({
      where: { user: { email: testEmail } },
    });
    await prisma.editorProfile.deleteMany({
      where: { user: { email: "test_bb_editor@acmetest.io" } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [testEmail, "test_bb_admin@acmetest.io", "test_bb_editor@acmetest.io"] } },
    });
    await prisma.brandCallBooking.deleteMany({
      where: { workEmail: { in: [testEmail, unbookedEmail] } },
    });
  }

  beforeAll(async () => {
    await cleanup();

    const admin = await prisma.user.create({
      data: {
        supabaseId: "bb-test-admin",
        email: "test_bb_admin@acmetest.io",
        name: "Test Admin",
        username: "test_bb_admin",
        role: "ADMIN",
      },
    });
    adminId = admin.id;
    adminToken = `creatorflow_token_${admin.id}`;

    const editor = await prisma.user.create({
      data: {
        supabaseId: "bb-test-editor",
        email: "test_bb_editor@acmetest.io",
        name: "Test Editor",
        username: "test_bb_editor",
        role: "EDITOR",
      },
    });
    editorId = editor.id;
    editorToken = `creatorflow_token_${editor.id}`;
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("blocks CREATOR registration when no call booking exists (403)", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      supabaseId: "sb_unbooked_1",
      email: unbookedEmail,
      name: "Unbooked Brand",
      username: "unbooked_brand_1",
      password: "password123",
      role: "CREATOR",
    });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("allows submitting a 2-tab brand call booking", async () => {
    const res = await request(app).post("/api/v1/brand-bookings").send({
      contactType: "A brand / business",
      firstName: "Aarav",
      lastName: "Mehta",
      workEmail: testEmail.toUpperCase(),
      phoneCountryCode: "+91",
      phoneNumber: "9876543210",
      companyName: "Acme Test Studio",
      companyWebsite: "https://acmetest.io",
      businessCategory: "Tech & SaaS",
      targetPlatforms: "Instagram Reels & YouTube Shorts",
      monthlyBudget: "₹25,000 – ₹1,00,000",
      hasExistingContent: "Yes — Podcasts / YouTube videos ready",
      launchTimeline: "Immediately (This week)",
      notes: "Prefer 4 PM IST",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.workEmail).toBe(testEmail);
    expect(res.body.data.status).toBe("PENDING");
    bookingId = res.body.data.id;
  });

  it("blocks CREATOR registration while call booking is still PENDING (403)", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      supabaseId: "sb_pending_1",
      email: testEmail,
      name: "Acme Test Studio",
      username: "acme_test_brand",
      password: "password123",
      role: "CREATOR",
    });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/pending admin approval/i);
  });

  it("prevents non-admin from listing or approving brand bookings (403)", async () => {
    const listRes = await request(app)
      .get("/api/v1/admin/brand-bookings")
      .set("Authorization", `Bearer ${editorToken}`);
    expect(listRes.status).toBe(403);

    const reviewRes = await request(app)
      .patch(`/api/v1/admin/brand-bookings/${bookingId}/review`)
      .set("Authorization", `Bearer ${editorToken}`)
      .send({ status: "APPROVED" });
    expect(reviewRes.status).toBe(403);
  });

  it("allows Admin to list bookings and approve the work email", async () => {
    const listRes = await request(app)
      .get("/api/v1/admin/brand-bookings?status=PENDING")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.bookings.some((b: { id: string }) => b.id === bookingId)).toBe(true);

    const approveRes = await request(app)
      .patch(`/api/v1/admin/brand-bookings/${bookingId}/review`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "APPROVED", adminNotes: "Verified on discovery call" });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe("APPROVED");

    const statusRes = await request(app).get(
      `/api/v1/brand-bookings/status?email=${encodeURIComponent(testEmail)}`
    );
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe("APPROVED");
    expect(statusRes.body.data.alreadyRegistered).toBe(false);
  });

  it("allows CREATOR registration and login with the approved work email", async () => {
    const regRes = await request(app).post("/api/v1/auth/register").send({
      supabaseId: "sb_approved_brand_1",
      email: testEmail,
      name: "Acme Test Studio",
      username: "acme_test_brand",
      password: "password123",
      role: "CREATOR",
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.email).toBe(testEmail);
    expect(regRes.body.data.role).toBe("CREATOR");

    const loginRes = await request(app).post("/api/v1/auth/login").send({
      username: testEmail,
      password: "password123",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe(testEmail);
    expect(loginRes.body.data.user.role).toBe("CREATOR");
  });
});
