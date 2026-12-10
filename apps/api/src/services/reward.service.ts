import { RewardStatus, Campaign } from "@prisma/client";
import { prisma } from "../repositories/prisma";
import { NotFoundError, ForbiddenError, ConflictError } from "../errors";
import { auditLogService } from "./audit-log.service";
import { notificationService } from "./notification.service";
import { config } from "../config";
import { earningsCalculationService } from "./earnings-calculation.service";

async function getFeePercentage(): Promise<number> {
  const setting = await prisma.adminSetting.findUnique({
    where: { key: "platformFeePercentage" },
  });
  if (!setting) return config.defaults.platformFeePercentage;
  const parsed = parseInt(setting.value, 10);
  return isNaN(parsed) ? config.defaults.platformFeePercentage : parsed;
}

/**
 * Computes view-based reward for a clip using the editor's combined verified views
 * across all non-cancelled clips in the same campaign, while respecting the slot cap.
 */
async function computeCombinedClipsReward(params: {
  campaign: Campaign;
  editorId: string;
  clipViews: number;
  feePercentage: number;
  excludeRewardId?: string;
}) {
  const { campaign, editorId, feePercentage, excludeRewardId } = params;
  const verifiedViews = Math.max(0, params.clipViews);

  const maxEarning =
    campaign.maximumEditorEarning > 0
      ? campaign.maximumEditorEarning
      : Math.floor((campaign.editorRewardPool || campaign.rewardAmount) / (campaign.editorSlots || 1));

  const rate =
    campaign.earningPer1000Views > 0
      ? campaign.earningPer1000Views
      : campaign.minimumViews > 0
      ? Math.floor(maxEarning / (campaign.minimumViews / 1000))
      : Math.floor(maxEarning / 10);

  const priorRewards = await prisma.reward.findMany({
    where: {
      campaignId: campaign.id,
      editorId,
      status: { not: RewardStatus.CANCELLED },
      ...(excludeRewardId ? { id: { not: excludeRewardId } } : {}),
    },
    select: {
      verifiedViews: true,
      netAmount: true,
      calculatedAmount: true,
    },
  });

  const priorVerifiedViews = priorRewards.reduce((sum, r) => sum + r.verifiedViews, 0);
  const priorNetAmount = priorRewards.reduce((sum, r) => sum + r.netAmount, 0);
  const priorCalculatedAmount = priorRewards.reduce((sum, r) => sum + r.calculatedAmount, 0);

  const combinedVerifiedViews = priorVerifiedViews + verifiedViews;
  const combinedResult = earningsCalculationService.calculateEditorEarning({
    verifiedViews: combinedVerifiedViews,
    earningPer1000ViewsMinor: rate,
    maximumEditorEarningMinor: maxEarning,
  });

  const netAmount = Math.max(0, combinedResult.finalEarningMinor - priorNetAmount);
  const calculatedAmount = Math.max(0, combinedResult.calculatedEarningMinor - priorCalculatedAmount);
  const platformFee = feePercentage > 0 ? Math.floor((netAmount * feePercentage) / 100) : 0;
  const grossAmount = netAmount + platformFee;

  return {
    verifiedViews,
    calculatedAmount,
    netAmount,
    platformFee,
    grossAmount,
    combinedVerifiedViews,
    combinedNetAmount: Math.max(combinedResult.finalEarningMinor, priorNetAmount + netAmount),
  };
}

export const rewardService = {
  async createPending(
    publishedPostId: string,
    campaignId: string,
    editorId: string,
    amountOrViews: number,
    options?: { isViews?: boolean }
  ) {
    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) throw new NotFoundError("Campaign");

    const feePercentage = campaign.platformFeePercentage ?? (await getFeePercentage());

    let verifiedViews = 0;
    let calculatedAmount = 0;
    let grossAmount = 0;
    let platformFee = 0;
    let netAmount = 0;

    if (options?.isViews && (campaign.earningPer1000Views > 0 || amountOrViews > 0)) {
      const computed = await computeCombinedClipsReward({
        campaign,
        editorId,
        clipViews: amountOrViews,
        feePercentage,
      });
      verifiedViews = computed.verifiedViews;
      calculatedAmount = computed.calculatedAmount;
      netAmount = computed.netAmount;
      platformFee = computed.platformFee;
      grossAmount = computed.grossAmount;
    } else {
      netAmount = campaign.editorRewardPool || campaign.rewardAmount || amountOrViews;
      platformFee = feePercentage > 0 ? Math.floor((netAmount * feePercentage) / 100) : 0;
      grossAmount = netAmount + platformFee;
      calculatedAmount = netAmount;
      verifiedViews = campaign.minimumViews || 0;
    }

    const reward = await prisma.reward.create({
      data: {
        publishedPostId,
        campaignId,
        editorId,
        verifiedViews,
        calculatedAmount,
        grossAmount,
        platformFee,
        netAmount,
        feePercentage,
        status: RewardStatus.PENDING,
      },
    });

    await auditLogService.log(null, "REWARD_CREATED", "Reward", reward.id, null, {
      grossAmount,
      platformFee,
      netAmount,
      verifiedViews,
    });
    return reward;
  },

  async updateViews(id: string, creatorId: string, verifiedViews: number) {
    const reward = await this.findById(id);
    if (reward.campaign.creatorId !== creatorId) throw new ForbiddenError("You do not own this campaign");
    if (reward.status !== RewardStatus.PENDING) {
      throw new ConflictError("Can only update views for pending rewards");
    }

    const campaign = await prisma.campaign.findUnique({ where: { id: reward.campaignId } });
    if (!campaign) throw new NotFoundError("Campaign");

    const feePercentage = campaign.platformFeePercentage ?? (await getFeePercentage());
    const computed = await computeCombinedClipsReward({
      campaign,
      editorId: reward.editorId,
      clipViews: verifiedViews,
      feePercentage,
      excludeRewardId: id,
    });

    const [updated] = await prisma.$transaction([
      prisma.reward.update({
        where: { id },
        data: {
          verifiedViews: computed.verifiedViews,
          calculatedAmount: computed.calculatedAmount,
          netAmount: computed.netAmount,
          platformFee: computed.platformFee,
          grossAmount: computed.grossAmount,
        },
      }),
      prisma.publishedPost.update({
        where: { id: reward.publishedPostId },
        data: { verifiedViews: computed.verifiedViews },
      }),
    ]);

    return updated;
  },

  async findById(id: string) {
    const reward = await prisma.reward.findUnique({
      where: { id },
      include: {
        campaign: { select: { id: true, title: true, creatorId: true } },
        editor: {
          select: {
            id: true,
            name: true,
            username: true,
            phoneNumber: true,
            editorProfile: { select: { upiId: true } },
          },
        },
        publishedPost: true,
      },
    });
    if (!reward) throw new NotFoundError("Reward");
    return reward;
  },

  async findByEditor(editorId: string, page = 1, limit = 50) {
    const [rewards, total] = await Promise.all([
      prisma.reward.findMany({
        where: { editorId },
        include: {
          campaign: { select: { id: true, title: true, socialPlatform: true } },
          publishedPost: { select: { id: true, postUrl: true, verifiedViews: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.reward.count({ where: { editorId } }),
    ]);
    return { rewards, total, page, limit };
  },

  /** Brand approves verified view payout -> queued for Admin manual UPI settlement */
  async approve(id: string, creatorId: string) {
    const reward = await this.findById(id);
    if (reward.campaign.creatorId !== creatorId) throw new ForbiddenError("You do not own this campaign");
    if (reward.status !== RewardStatus.PENDING) {
      throw new ConflictError(`Reward is already ${reward.status}`);
    }

    const result = await prisma.reward.updateMany({
      where: { id, status: RewardStatus.PENDING },
      data: { status: RewardStatus.APPROVED },
    });

    if (result.count === 0) {
      throw new ConflictError("Reward has already been approved or processed");
    }

    const updated = await prisma.reward.findUnique({ where: { id } });

    await notificationService.create(
      reward.editorId,
      "REWARD_APPROVED",
      "Payout Approved",
      `Your earning of ₹${(reward.netAmount / 100).toLocaleString("en-IN")} for "${reward.campaign.title}" is approved and queued for manual UPI payout.`
    );
    await auditLogService.log(
      creatorId,
      "REWARD_APPROVED_FOR_PAYOUT",
      "Reward",
      id,
      { status: "PENDING" },
      { status: "APPROVED" }
    );
    return updated!;
  },

  async settlePaid(
    id: string,
    actorId: string,
    auditAction: "REWARD_PAID_MANUALLY" | "REWARD_PAID_BY_CREATOR",
    payoutReference?: string
  ) {
    const reward = await this.findById(id);
    if (reward.status === RewardStatus.CREDITED) {
      throw new ConflictError("Reward is already marked as paid");
    }
    if (reward.status === RewardStatus.CANCELLED) {
      throw new ConflictError("Cannot mark a cancelled reward as paid");
    }

    const updated = await prisma.reward.update({
      where: { id },
      data: {
        status: RewardStatus.CREDITED,
        creditedAt: new Date(),
        payoutReference: payoutReference?.trim() || null,
      },
    });

    const upiSuffix = reward.editor.editorProfile?.upiId
      ? ` (${reward.editor.editorProfile.upiId})`
      : "";

    await notificationService.create(
      reward.editorId,
      "REWARD_PAID",
      "UPI Payout Sent",
      `₹${(reward.netAmount / 100).toLocaleString("en-IN")} has been paid manually to your UPI${upiSuffix} for "${reward.campaign.title}".`
    );
    await auditLogService.log(
      actorId,
      auditAction,
      "Reward",
      id,
      { status: reward.status },
      { status: "CREDITED", payoutReference: updated.payoutReference }
    );

    return updated;
  },

  /** Brand/Creator marks an approved reward on their own campaign as paid manually via UPI */
  async markPaidByCreator(id: string, creatorId: string, payoutReference?: string) {
    const reward = await this.findById(id);
    if (reward.campaign.creatorId !== creatorId) {
      throw new ForbiddenError("You do not own this campaign");
    }
    if (reward.status !== RewardStatus.APPROVED) {
      throw new ConflictError(
        reward.status === RewardStatus.CREDITED
          ? "Reward is already marked as paid"
          : "Approve the payout first before marking it as paid"
      );
    }
    return this.settlePaid(id, creatorId, "REWARD_PAID_BY_CREATOR", payoutReference);
  },

  /** Admin marks an approved/pending reward as paid manually via UPI */
  async markPaidByAdmin(id: string, adminId: string, payoutReference?: string) {
    return this.settlePaid(id, adminId, "REWARD_PAID_MANUALLY", payoutReference);
  },

  async cancel(id: string, actorId: string) {
    const reward = await this.findById(id);
    if (reward.status === RewardStatus.CREDITED) {
      throw new ConflictError("Cannot cancel a paid reward");
    }

    const updated = await prisma.reward.update({
      where: { id },
      data: { status: RewardStatus.CANCELLED },
    });

    await notificationService.create(
      reward.editorId,
      "REWARD_CANCELLED",
      "Reward Cancelled",
      `Your reward for "${reward.campaign.title}" was cancelled`
    );
    await auditLogService.log(actorId, "REWARD_CANCELLED", "Reward", id, { status: reward.status }, { status: "CANCELLED" });
    return updated;
  },
};
