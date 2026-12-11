export type AdminCampaignStatus = "DRAFT" | "PUBLISHED" | "PAUSED" | "COMPLETED" | "CANCELLED";

export interface AdminCampaign {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  thumbnail: string | null;
  category: string;
  socialPlatform: string;
  videoUrl: string | null;
  rewardAmount: number;
  maxEarn: number | null;
  campaignFund: number;
  platformFeePercentage: number;
  platformFee: number;
  editorRewardPool: number;
  editorSlots: number;
  maximumEditorEarning: number;
  earningPer1000Views: number;
  currency: string;
  deadline: string;
  status: AdminCampaignStatus;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: string;
    name: string;
    username: string;
    email?: string;
  };
  _count?: {
    applications: number;
    submissions: number;
  };
}

export interface AdminUser {
  id: string;
  name: string;
  username: string;
  email: string;
  phoneNumber?: string | null;
  role: "CREATOR" | "EDITOR" | "ADMIN";
  isActive: boolean;
  createdAt: string;
  editorProfile?: {
    upiId?: string | null;
  } | null;
}

export interface AdminStats {
  users: number;
  usersByRole: Array<{ role: string; _count: number }>;
  campaigns: Array<{ status: string; _count: number }>;
  rewards: Array<{ status: string; _count: number }>;
  totalCampaigns: number;
  activeCampaigns: number;
  completedCampaigns: number;
  pausedCampaigns: number;
  draftCampaigns: number;
  pendingManualPayouts: number;
  pendingManualPayoutsCount?: number;
  totalGMV: number;
  totalPlatformFeesEarned: number;
  totalEditorRewardPool?: number;
  totalDisbursedToEditors: number;
  totalSubmissions: number;
  totalPublishedPosts: number;
  pendingReports: number;
  recentCampaigns: AdminCampaign[];
  recentLogs: Array<{
    id: string;
    action: string;
    entity: string;
    entityId: string | null;
    createdAt: string;
    actor?: {
      id: string;
      name: string;
      role: string;
    } | null;
  }>;
}

export interface AdminReport {
  id: string;
  reporterId: string;
  entityType: string;
  entityId: string;
  reason: string;
  description: string | null;
  resolved: boolean;
  resolvedAt: string | null;
  createdAt: string;
  reporter?: {
    id: string;
    name: string;
  };
}

export interface AdminAuditLog {
  id: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  oldValue: unknown;
  newValue: unknown;
  metadata: unknown;
  createdAt: string;
  actor?: {
    id: string;
    name: string;
    role: string;
  } | null;
}

export interface RevenueSummary {
  totalGMV: number;
  totalPlatformFees: number;
  totalDisbursedToEditors: number;
  pendingManualPayouts: number;
  pendingManualPayoutsCount?: number;
  takeRate: number;
  timeframe: string;
  periodGMV: number;
  periodPlatformFees: number;
  periodDisbursed: number;
  periodTransactionsCount: number;
  averageTransactionFee: number;
}

export interface RevenueChartPoint {
  key: string;
  label: string;
  gross: number;
  platformFee: number;
  netPayout: number;
  transactions: number;
}

export interface RevenueTransaction {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignCategory: string;
  platform: string;
  creatorName: string;
  creatorUsername: string;
  editorId: string;
  editorName: string;
  editorUsername: string;
  editorPhone?: string | null;
  editorUpiId?: string | null;
  postUrl?: string | null;
  payoutReference?: string | null;
  verifiedViews: number;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  feePercentage: number;
  status: string;
  creditedAt: string;
}

export interface TopCampaignRevenue {
  id: string;
  title: string;
  creatorName: string;
  totalRevenue: number;
  totalDisbursed: number;
  transactionCount: number;
}

export interface RevenueAnalyticsResponse {
  summary: RevenueSummary;
  chartData: RevenueChartPoint[];
  transactions: RevenueTransaction[];
  topCampaigns: TopCampaignRevenue[];
}

export type BrandRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface AdminBrandBooking {
  id: string;
  contactType: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  phoneCountryCode: string;
  phoneNumber: string;
  companyName: string;
  companyWebsite: string;
  businessCategory: string;
  targetPlatforms: string;
  monthlyBudget: string;
  hasExistingContent: string;
  launchTimeline: string;
  notes: string | null;
  status: BrandRequestStatus;
  adminNotes: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  accountCreated: boolean;
  registeredUser: {
    id: string;
    email: string;
    username: string;
    isActive: boolean;
    createdAt: string;
  } | null;
}

export interface AdminBrandBookingSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export const formatRupees = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;
export const formatPaise = (paise: number) => `₹${(Math.floor(paise || 0) / 100).toLocaleString("en-IN")}`;
export const formatViews = (views: number) => (views || 0).toLocaleString("en-IN");
export const formatDate = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
};

