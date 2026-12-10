import { SubmissionStatus, ApplicationStatus, CampaignStatus } from "@prisma/client";
import { prisma } from "../repositories/prisma";
import { NotFoundError, ForbiddenError, ConflictError } from "../errors";
import { auditLogService } from "./audit-log.service";
import { notificationService } from "./notification.service";

const ALLOWED_TRANSITIONS: Record<SubmissionStatus, SubmissionStatus[]> = {
  DRAFT: [SubmissionStatus.SUBMITTED],
  SUBMITTED: [SubmissionStatus.APPROVED, SubmissionStatus.CHANGES_REQUESTED, SubmissionStatus.REJECTED],
  CHANGES_REQUESTED: [SubmissionStatus.SUBMITTED],
  APPROVED: [],
  REJECTED: [],
};

export const submissionService = {
  async create(
    editorId: string,
    campaignId: string,
    data: { submissionId?: string; contentUrl: string; caption?: string; notes?: string }
  ) {
    // Must have an approved application (editor slot)
    const application = await prisma.campaignApplication.findUnique({
      where: { campaignId_editorId: { campaignId, editorId } },
    });
    if (!application || application.status !== ApplicationStatus.APPROVED) {
      throw new ForbiddenError("You must have an approved application to submit content");
    }

    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) throw new NotFoundError("Campaign");
    if (campaign.status === CampaignStatus.COMPLETED || campaign.status === CampaignStatus.CANCELLED) {
      throw new ConflictError("This campaign is no longer accepting clip submissions");
    }

    const { submissionId, ...contentData } = data;

    // Targeted revision of an existing draft / changes-requested clip
    if (submissionId) {
      const existingSubmission = await prisma.contentSubmission.findUnique({
        where: { id: submissionId },
      });
      if (!existingSubmission) throw new NotFoundError("Submission");
      if (existingSubmission.editorId !== editorId || existingSubmission.campaignId !== campaignId) {
        throw new ForbiddenError("You do not own this submission for this campaign");
      }
      if (
        existingSubmission.status !== SubmissionStatus.CHANGES_REQUESTED &&
        existingSubmission.status !== SubmissionStatus.DRAFT
      ) {
        throw new ConflictError(
          "Only draft or changes-requested submissions can be revised",
          "SUBMISSION_NOT_REVISABLE"
        );
      }

      const updated = await prisma.contentSubmission.update({
        where: { id: existingSubmission.id },
        data: {
          ...contentData,
          status: SubmissionStatus.SUBMITTED,
          submittedAt: new Date(),
        },
      });
      await notificationService.create(
        campaign.creatorId,
        "SUBMISSION_SUBMITTED",
        "Revised Clip Submitted",
        `An editor resubmitted a revised clip for "${campaign.title}".`
      );
      await auditLogService.log(editorId, "SUBMISSION_RESUBMITTED", "ContentSubmission", updated.id, null, { campaignId });
      return updated;
    }

    // Multiple clips allowed per approved editor slot: create a fresh ContentSubmission row
    const submission = await prisma.contentSubmission.create({
      data: {
        ...contentData,
        campaignId,
        editorId,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
    });
    await notificationService.create(
      campaign.creatorId,
      "SUBMISSION_SUBMITTED",
      "New Clip Submitted",
      `An editor submitted a new clip for "${campaign.title}".`
    );
    await auditLogService.log(editorId, "SUBMISSION_CREATED", "ContentSubmission", submission.id, null, { campaignId });
    return submission;
  },

  async findById(id: string) {
    const submission = await prisma.contentSubmission.findUnique({
      where: { id },
      include: {
        campaign: { select: { id: true, title: true, creatorId: true, rewardAmount: true } },
        editor: { select: { id: true, name: true, username: true } },
        publishedPost: true,
      },
    });
    if (!submission) throw new NotFoundError("Submission");
    return submission;
  },

  async findByCampaign(campaignId: string, creatorId: string) {
    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) throw new NotFoundError("Campaign");
    if (campaign.creatorId !== creatorId) throw new ForbiddenError("You do not own this campaign");

    return prisma.contentSubmission.findMany({
      where: { campaignId },
      include: {
        editor: { select: { id: true, name: true, username: true, avatarUrl: true } },
        campaign: { select: { id: true, title: true, rewardAmount: true, editorRewardPool: true, earningPer1000Views: true } },
        publishedPost: {
          include: {
            reward: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async findByEditor(editorId: string) {
    return prisma.contentSubmission.findMany({
      where: { editorId },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
            status: true,
            thumbnail: true,
            deadline: true,
            rewardAmount: true,
            campaignFund: true,
            editorRewardPool: true,
            editorSlots: true,
            maximumEditorEarning: true,
            earningPer1000Views: true,
            socialPlatform: true,
            category: true,
            currency: true,
            videoUrl: true,
            creator: { select: { id: true, name: true, username: true, avatarUrl: true } },
          },
        },
        publishedPost: {
          include: {
            reward: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async transition(id: string, actorId: string, toStatus: SubmissionStatus, actorRole: "CREATOR" | "EDITOR", feedback?: string) {
    const submission = await this.findById(id);
    const allowed = ALLOWED_TRANSITIONS[submission.status];
    if (!allowed.includes(toStatus)) {
      throw new ConflictError(`Cannot transition from ${submission.status} to ${toStatus}`);
    }

    const isEditorAction = toStatus === SubmissionStatus.SUBMITTED;
    if (isEditorAction) {
      if (submission.editorId !== actorId) throw new ForbiddenError("You do not own this submission");
    } else {
      if (submission.campaign.creatorId !== actorId) throw new ForbiddenError("You do not own this campaign");
    }

    const data: Record<string, unknown> = {
      status: toStatus,
      ...(toStatus === SubmissionStatus.SUBMITTED && { submittedAt: new Date() }),
      ...(toStatus !== SubmissionStatus.SUBMITTED && { reviewedAt: new Date() }),
      ...(feedback && { feedback }),
    };

    const updated = await prisma.contentSubmission.update({ where: { id }, data });

    // Notify
    const recipientId = isEditorAction ? submission.campaign.creatorId : submission.editorId;
    await notificationService.create(
      recipientId,
      `SUBMISSION_${toStatus}`,
      `Submission ${toStatus.replace("_", " ").toLowerCase()}`,
      `A content submission for "${submission.campaign.title}" is ${toStatus.toLowerCase().replace("_", " ")}`
    );
    await auditLogService.log(actorId, `SUBMISSION_${toStatus}`, "ContentSubmission", id, { status: submission.status }, { status: toStatus });
    return updated;
  },
};
