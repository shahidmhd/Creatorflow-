import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { app } from "../../app";
import { prisma } from "../../repositories/prisma";
import { CampaignStatus, ApplicationStatus, SubmissionStatus, PublishedPostStatus, RewardStatus } from "@prisma/client";
import { rewardService } from "../../services/reward.service";

describe("Submission Lifecycle & Reward Integrity Integration Tests", () => {
  let creatorId: string;
  let editorId: string;
  let otherEditorId: string;
  let adminId: string;
  let creatorToken: string;
  let editorToken: string;
  let otherEditorToken: string;
  let adminToken: string;

  beforeAll(async () => {
    // Clean up
    await prisma.reward.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.publishedPost.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.contentSubmission.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.campaignApplication.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.campaign.deleteMany({ where: { title: { startsWith: "[SUB_TEST]" } } });
    await prisma.editorProfile.deleteMany({
      where: { user: { email: { in: ["test_sub_editor@test.com", "test_sub_other@test.com"] } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: ["test_sub_creator@test.com", "test_sub_editor@test.com", "test_sub_other@test.com", "test_sub_admin@test.com"] } },
    });

    const admin = await prisma.user.create({
      data: {
        supabaseId: "test-sub-admin-id",
        email: "test_sub_admin@test.com",
        name: "Sub Test Admin",
        username: "testadmin_sub",
        role: "ADMIN",
      },
    });
    adminId = admin.id;
    adminToken = `creatorflow_token_${admin.id}`;

    // Create Creator
    const creator = await prisma.user.create({
      data: {
        supabaseId: "test-sub-creator-id",
        email: "test_sub_creator@test.com",
        name: "Sub Test Creator",
        username: "testcreator_sub",
        role: "CREATOR",
      },
    });
    creatorId = creator.id;
    creatorToken = `creatorflow_token_${creator.id}`;

    // Create Editor with phone and UPI ID
    const editor = await prisma.user.create({
      data: {
        supabaseId: "test-sub-editor-id",
        email: "test_sub_editor@test.com",
        name: "Sub Test Editor",
        username: "testeditor_sub",
        phoneNumber: "+91 9876543210",
        role: "EDITOR",
        editorProfile: { create: { upiId: "subeditor@okaxis" } },
      },
    });
    editorId = editor.id;
    editorToken = `creatorflow_token_${editor.id}`;

    // Create Other Editor (not approved)
    const other = await prisma.user.create({
      data: {
        supabaseId: "test-sub-other-id",
        email: "test_sub_other@test.com",
        name: "Other Editor",
        username: "testother_sub",
        role: "EDITOR",
      },
    });
    otherEditorId = other.id;
    otherEditorToken = `creatorflow_token_${other.id}`;
  });

  afterAll(async () => {
    await prisma.reward.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.publishedPost.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.contentSubmission.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.campaignApplication.deleteMany({ where: { campaign: { title: { startsWith: "[SUB_TEST]" } } } });
    await prisma.campaign.deleteMany({ where: { title: { startsWith: "[SUB_TEST]" } } });
    await prisma.editorProfile.deleteMany({ where: { userId: { in: [editorId, otherEditorId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [creatorId, editorId, otherEditorId, adminId] } } });
    await prisma.$disconnect();
  });

  it("prevents submitting content without an approved application", async () => {
    const campaign = await prisma.campaign.create({
      data: {
        creatorId,
        title: "[SUB_TEST] Unapproved Editor Test",
        description: "Test",
        category: "Tech",
        socialPlatform: "Instagram",
        rewardAmount: 100000,
        deadline: new Date(Date.now() + 86400000),
        status: CampaignStatus.PUBLISHED,
      },
    });

    const res = await request(app)
      .post("/api/v1/submissions")
      .set("Authorization", `Bearer ${otherEditorToken}`)
      .send({
        campaignId: campaign.id,
        contentUrl: "https://example.com/video.mp4",
        caption: "Test caption",
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain("must have an approved application");
  });

  it("allows multiple clips per approved slot and handles targeted revisions cleanly", async () => {
    const campaign = await prisma.campaign.create({
      data: {
        creatorId,
        title: "[SUB_TEST] Full Lifecycle Campaign",
        description: "Full lifecycle test",
        category: "Tech",
        socialPlatform: "Instagram",
        rewardAmount: 100000, // ₹1,000 in paise
        deadline: new Date(Date.now() + 86400000),
        status: CampaignStatus.PUBLISHED,
      },
    });

    // Create approved application for editor
    await prisma.campaignApplication.create({
      data: {
        campaignId: campaign.id,
        editorId,
        status: ApplicationStatus.APPROVED,
      },
    });

    // 1. Initial submission (Clip 1)
    const subRes1 = await request(app)
      .post("/api/v1/submissions")
      .set("Authorization", `Bearer ${editorToken}`)
      .send({
        campaignId: campaign.id,
        contentUrl: "https://example.com/draft-v1.mp4",
        caption: "Draft v1",
      });

    expect(subRes1.status).toBe(201);
    expect(subRes1.body.data.status).toBe("SUBMITTED");
    const subId = subRes1.body.data.id;

    // 2. Submit a second clip while Clip 1 is SUBMITTED -> Should succeed with 201
    const subRes2 = await request(app)
      .post("/api/v1/submissions")
      .set("Authorization", `Bearer ${editorToken}`)
      .send({
        campaignId: campaign.id,
        contentUrl: "https://example.com/clip-2.mp4",
        caption: "Clip 2",
      });

    expect(subRes2.status).toBe(201);
    expect(subRes2.body.data.id).not.toBe(subId);
    expect(subRes2.body.data.status).toBe("SUBMITTED");

    // 3. Creator requests changes on Clip 1
    const reqChangesRes = await request(app)
      .post(`/api/v1/submissions/${subId}/request-changes`)
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({ feedback: "Needs higher volume and faster cuts" });

    expect(reqChangesRes.status).toBe(200);
    expect(reqChangesRes.body.data.status).toBe("CHANGES_REQUESTED");
    expect(reqChangesRes.body.data.feedback).toBe("Needs higher volume and faster cuts");

    // 4. Editor resubmits revised Clip 1 with submissionId -> Updates Clip 1 in place
    const resubmitRes = await request(app)
      .post("/api/v1/submissions")
      .set("Authorization", `Bearer ${editorToken}`)
      .send({
        campaignId: campaign.id,
        submissionId: subId,
        contentUrl: "https://example.com/draft-v2-revised.mp4",
        caption: "Draft v2 with faster cuts",
      });

    expect(resubmitRes.status).toBe(201);
    expect(resubmitRes.body.data.id).toBe(subId); // SAME ID!
    expect(resubmitRes.body.data.status).toBe("SUBMITTED");
    expect(resubmitRes.body.data.contentUrl).toBe("https://example.com/draft-v2-revised.mp4");

    // Verify DB count is 2 (Clip 1 + Clip 2)
    const totalSubs = await prisma.contentSubmission.count({
      where: { campaignId: campaign.id, editorId },
    });
    expect(totalSubs).toBe(2);

    // 5. Creator approves content
    const approveSubRes = await request(app)
      .post(`/api/v1/submissions/${subId}/approve`)
      .set("Authorization", `Bearer ${creatorToken}`);

    expect(approveSubRes.status).toBe(200);
    expect(approveSubRes.body.data.status).toBe("APPROVED");

    // 6. Editor submits published post URL
    const postRes = await request(app)
      .post("/api/v1/published-posts")
      .set("Authorization", `Bearer ${editorToken}`)
      .send({
        submissionId: subId,
        postUrl: "https://instagram.com/reel/123456789",
        platform: "Instagram",
      });

    expect(postRes.status).toBe(201);
    expect(postRes.body.data.status).toBe("PENDING_VERIFICATION");
    const postId = postRes.body.data.id;

    // 7. Duplicate published post fails
    const postResDup = await request(app)
      .post("/api/v1/published-posts")
      .set("Authorization", `Bearer ${editorToken}`)
      .send({
        submissionId: subId,
        postUrl: "https://instagram.com/reel/999999999",
        platform: "Instagram",
      });

    expect(postResDup.status).toBe(409);
    expect(postResDup.body.error).toContain("already been submitted");

    // 8. Creator verifies post -> triggers pending reward creation
    const verifyRes = await request(app)
      .post(`/api/v1/published-posts/${postId}/verify`)
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({ verificationNotes: "All hashtags verified" });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status).toBe("VERIFIED");

    // Check reward in DB (100% editor rate + 15% platform fee)
    const reward = await prisma.reward.findUnique({
      where: { publishedPostId: postId },
    });
    expect(reward).toBeDefined();
    expect(reward!.netAmount).toBe(100000);   // ₹1,000 editor earned in paise
    expect(reward!.platformFee).toBe(15000); // +15% = ₹150 in paise
    expect(reward!.grossAmount).toBe(115000); // ₹1,150 total
    expect(reward!.status).toBe(RewardStatus.PENDING);

    // 9. Creator approves reward -> moves to APPROVED (manual UPI queue)
    const approveRewardRes = await request(app)
      .post(`/api/v1/rewards/${reward!.id}/approve`)
      .set("Authorization", `Bearer ${creatorToken}`);

    expect(approveRewardRes.status).toBe(200);
    expect(approveRewardRes.body.data.status).toBe(RewardStatus.APPROVED);

    // 10. Attempting to approve reward again fails with 409
    const secondApprove = await request(app)
      .post(`/api/v1/rewards/${reward!.id}/approve`)
      .set("Authorization", `Bearer ${creatorToken}`);

    expect(secondApprove.status).toBe(409);
    expect(secondApprove.body.error).toContain("Reward is already APPROVED");

    // 11. Creator fetches published posts and sees editor's UPI ID & phone number
    const campaignPostsRes = await request(app)
      .get(`/api/v1/published-posts/campaign/${campaign.id}`)
      .set("Authorization", `Bearer ${creatorToken}`);

    expect(campaignPostsRes.status).toBe(200);
    expect(campaignPostsRes.body.data[0].editor.phoneNumber).toBe("+91 9876543210");
    expect(campaignPostsRes.body.data[0].editor.editorProfile.upiId).toBe("subeditor@okaxis");

    // 12. Editor cannot mark their own reward as paid (403)
    const editorMarkPaid = await request(app)
      .post(`/api/v1/rewards/${reward!.id}/mark-paid`)
      .set("Authorization", `Bearer ${editorToken}`)
      .send({ payoutReference: "FAKE_UTR" });
    expect(editorMarkPaid.status).toBe(403);

    // 13. Creator marks approved payout as paid manually via UPI
    const creatorMarkPaidRes = await request(app)
      .post(`/api/v1/rewards/${reward!.id}/mark-paid`)
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({ payoutReference: "UTR123456789" });

    expect(creatorMarkPaidRes.status).toBe(200);
    expect(creatorMarkPaidRes.body.data.status).toBe(RewardStatus.CREDITED);
    expect(creatorMarkPaidRes.body.data.payoutReference).toBe("UTR123456789");
  });

  it("calculates combined verified-views earnings across multiple clips up to the slot cap", async () => {
    const campaign = await prisma.campaign.create({
      data: {
        creatorId,
        title: "[SUB_TEST] Multi-Clip Combined Views Campaign",
        description: "Multi-clip view calculation test",
        category: "Tech",
        socialPlatform: "Instagram",
        rewardAmount: 50000, // ₹500
        editorRewardPool: 50000,
        maximumEditorEarning: 50000, // ₹500 cap for 1 slot
        earningPer1000Views: 10000, // ₹100 / 1,000 views
        editorSlots: 1,
        deadline: new Date(Date.now() + 86400000),
        status: CampaignStatus.PUBLISHED,
      },
    });

    await prisma.campaignApplication.create({
      data: {
        campaignId: campaign.id,
        editorId,
        status: ApplicationStatus.APPROVED,
      },
    });

    const [sub1, sub2] = await Promise.all([
      prisma.contentSubmission.create({
        data: {
          campaignId: campaign.id,
          editorId,
          contentUrl: "https://example.com/multi-1.mp4",
          status: SubmissionStatus.APPROVED,
        },
      }),
      prisma.contentSubmission.create({
        data: {
          campaignId: campaign.id,
          editorId,
          contentUrl: "https://example.com/multi-2.mp4",
          status: SubmissionStatus.APPROVED,
        },
      }),
    ]);

    const [post1, post2] = await Promise.all([
      prisma.publishedPost.create({
        data: {
          submissionId: sub1.id,
          campaignId: campaign.id,
          editorId,
          postUrl: "https://instagram.com/reel/multi-1",
          platform: "Instagram",
        },
      }),
      prisma.publishedPost.create({
        data: {
          submissionId: sub2.id,
          campaignId: campaign.id,
          editorId,
          postUrl: "https://instagram.com/reel/multi-2",
          platform: "Instagram",
        },
      }),
    ]);

    // Clip 1: 1,500 verified views -> ₹150 (15000 paise)
    const verify1 = await request(app)
      .post(`/api/v1/published-posts/${post1.id}/verify`)
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({ verifiedViews: 1500 });
    expect(verify1.status).toBe(200);

    const reward1 = await prisma.reward.findUnique({ where: { publishedPostId: post1.id } });
    expect(reward1!.netAmount).toBe(15000);

    // Clip 2: 4,500 verified views -> Combined views = 6,000 (₹600 uncapped), capped at ₹500 -> ₹350 (35000 paise)
    const verify2 = await request(app)
      .post(`/api/v1/published-posts/${post2.id}/verify`)
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({ verifiedViews: 4500 });
    expect(verify2.status).toBe(200);

    const reward2 = await prisma.reward.findUnique({ where: { publishedPostId: post2.id } });
    expect(reward2!.netAmount).toBe(35000);
    expect(reward1!.netAmount + reward2!.netAmount).toBe(50000);
  });

  it("handles concurrent reward approval race condition atomically", async () => {
    // Create new campaign, submission, post, and pending reward
    const campaign = await prisma.campaign.create({
      data: {
        creatorId,
        title: "[SUB_TEST] Concurrent Reward Campaign",
        description: "Test reward concurrency",
        category: "Tech",
        socialPlatform: "Instagram",
        rewardAmount: 200000, // ₹2,000 = 200000 paise
        editorRewardPool: 200000,
        deadline: new Date(Date.now() + 86400000),
        status: CampaignStatus.PUBLISHED,
      },
    });

    const sub = await prisma.contentSubmission.create({
      data: {
        campaignId: campaign.id,
        editorId,
        contentUrl: "https://example.com/v.mp4",
        status: SubmissionStatus.APPROVED,
      },
    });

    const post = await prisma.publishedPost.create({
      data: {
        submissionId: sub.id,
        campaignId: campaign.id,
        editorId,
        postUrl: "https://instagram.com/p/concurrent1",
        platform: "Instagram",
        status: PublishedPostStatus.VERIFIED,
      },
    });

    const reward = await rewardService.createPending(post.id, campaign.id, editorId, 200000);

    // Fire 2 simultaneous reward approve calls
    const results = await Promise.allSettled([
      rewardService.approve(reward.id, creatorId),
      rewardService.approve(reward.id, creatorId),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const updatedReward = await prisma.reward.findUnique({ where: { id: reward.id } });
    expect(updatedReward!.status).toBe(RewardStatus.APPROVED);

    // Admin can also mark an APPROVED reward as paid manually via UPI
    const adminMarkPaid = await request(app)
      .post(`/api/v1/admin/rewards/${reward.id}/mark-paid`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ payoutReference: "ADMIN_UTR_999" });
    expect(adminMarkPaid.status).toBe(200);
    expect(adminMarkPaid.body.data.status).toBe(RewardStatus.CREDITED);
    expect(adminMarkPaid.body.data.payoutReference).toBe("ADMIN_UTR_999");
  });
});
