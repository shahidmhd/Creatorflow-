"use client";

import { Suspense, useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Instagram,
  Layers,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
  Video,
  Youtube,
  CheckCircle2,
} from "lucide-react";
import { api, formatInrFromPaise } from "@/app/api";
import { StatusBadge } from "@/app/components";

interface CampaignCreatorInfo {
  id?: string;
  name: string;
  username?: string;
  avatarUrl?: string | null;
}

interface SubmissionItem {
  id: string;
  campaignId: string;
  status: "DRAFT" | "SUBMITTED" | "CHANGES_REQUESTED" | "APPROVED" | "REJECTED";
  submittedAt?: string;
  createdAt?: string;
  campaign: {
    id: string;
    title: string;
    status?: string;
    category?: string;
    rewardAmount: number;
    editorRewardPool?: number;
    editorSlots?: number;
    maximumEditorEarning?: number;
    earningPer1000Views?: number;
    socialPlatform?: string;
    videoUrl?: string | null;
    creator?: CampaignCreatorInfo;
  };
  publishedPost?: {
    id: string;
    postUrl: string;
    verifiedViews?: number;
    status: "PENDING_VERIFICATION" | "VERIFIED" | "REJECTED";
    reward?: {
      id: string;
      netAmount: number;
      status: string;
      verifiedViews: number;
    } | null;
  } | null;
}

interface ApplicationItem {
  id: string;
  campaignId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";
  createdAt?: string;
  campaign: {
    id: string;
    title: string;
    status: string;
    category?: string;
    rewardAmount: number;
    editorRewardPool?: number;
    editorSlots?: number;
    maximumEditorEarning?: number;
    earningPer1000Views?: number;
    socialPlatform?: string;
    videoUrl?: string | null;
    creator?: CampaignCreatorInfo;
  };
}

interface CampaignSubmissionSummary {
  campaignId: string;
  title: string;
  campaignStatus: string;
  category: string;
  socialPlatform: string;
  videoUrl?: string | null;
  creator?: CampaignCreatorInfo;
  slotCapMajor: number;
  rateVal: string;
  clipsCount: number;
  inReviewCount: number;
  changesRequestedCount: number;
  needsUrlCount: number;
  verifiedCount: number;
  combinedVerifiedViews: number;
  combinedEarnedPaise: number;
  latestActivityAt: number;
}

type StatusFilter = "ALL" | "SUBMITTED" | "AWAITING_CLIP" | "NEEDS_ACTION" | "VERIFIED" | "COMPLETED";
type PlatformFilter = "ALL" | "Instagram" | "YouTube";

const PAGE_SIZE = 6;

export default function EditorSubmissionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-navy" />
        </div>
      }
    >
      <EditorSubmissionsOverview />
    </Suspense>
  );
}

function EditorSubmissionsOverview() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCampaignId = searchParams.get("campaignId");

  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [approvedApplications, setApprovedApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  // Filter, Search & Pagination
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (queryCampaignId) {
      router.replace(`/editor/submissions/${queryCampaignId}?newClip=1`);
    }
  }, [queryCampaignId, router]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      const [subsRes, appsRes] = await Promise.all([
        api<SubmissionItem[]>("/submissions/mine").catch(() => []),
        api<ApplicationItem[]>("/applications/mine").catch(() => []),
      ]);
      setSubmissions(subsRes || []);
      setApprovedApplications((appsRes || []).filter((a) => a.status === "APPROVED"));
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load submissions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Group submissions + approved applications by campaignId
  const campaignSummaries = useMemo<CampaignSubmissionSummary[]>(() => {
    const map = new Map<string, CampaignSubmissionSummary>();

    const ensureEntry = (
      campaignId: string,
      camp: {
        title: string;
        status?: string;
        category?: string;
        socialPlatform?: string;
        videoUrl?: string | null;
        creator?: CampaignCreatorInfo;
        maximumEditorEarning?: number;
        editorRewardPool?: number;
        rewardAmount: number;
        editorSlots?: number;
        earningPer1000Views?: number;
      },
      activityTime: number
    ) => {
      const existing = map.get(campaignId);
      if (existing) {
        if (!existing.creator && camp.creator) existing.creator = camp.creator;
        if (!existing.videoUrl && camp.videoUrl) existing.videoUrl = camp.videoUrl;
        if (activityTime > existing.latestActivityAt) existing.latestActivityAt = activityTime;
        return existing;
      }

      const slotCapMinor =
        camp.maximumEditorEarning ||
        Math.floor((camp.editorRewardPool || camp.rewardAmount || 0) / (camp.editorSlots || 1));

      const created: CampaignSubmissionSummary = {
        campaignId,
        title: camp.title,
        campaignStatus: camp.status || "PUBLISHED",
        category: camp.category || "Campaign",
        socialPlatform: camp.socialPlatform || "Instagram",
        videoUrl: camp.videoUrl,
        creator: camp.creator,
        slotCapMajor: Math.floor(slotCapMinor / 100),
        rateVal: camp.earningPer1000Views ? (camp.earningPer1000Views / 100).toFixed(2) : "0.00",
        clipsCount: 0,
        inReviewCount: 0,
        changesRequestedCount: 0,
        needsUrlCount: 0,
        verifiedCount: 0,
        combinedVerifiedViews: 0,
        combinedEarnedPaise: 0,
        latestActivityAt: activityTime,
      };
      map.set(campaignId, created);
      return created;
    };

    for (const app of approvedApplications) {
      const ts = app.createdAt ? new Date(app.createdAt).getTime() : 0;
      ensureEntry(app.campaignId, app.campaign, ts);
    }

    for (const sub of submissions) {
      const ts = new Date(sub.submittedAt || sub.createdAt || 0).getTime();
      const entry = ensureEntry(sub.campaignId, sub.campaign, ts);
      entry.clipsCount += 1;

      if (sub.status === "SUBMITTED") entry.inReviewCount += 1;
      if (sub.status === "CHANGES_REQUESTED") entry.changesRequestedCount += 1;
      if (sub.status === "APPROVED" && !sub.publishedPost) entry.needsUrlCount += 1;

      if (sub.publishedPost?.status === "VERIFIED") {
        entry.verifiedCount += 1;
        entry.combinedVerifiedViews +=
          sub.publishedPost.verifiedViews ?? sub.publishedPost.reward?.verifiedViews ?? 0;
        if (sub.publishedPost.reward && sub.publishedPost.reward.status !== "CANCELLED") {
          entry.combinedEarnedPaise += sub.publishedPost.reward.netAmount || 0;
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => b.latestActivityAt - a.latestActivityAt);
  }, [approvedApplications, submissions]);

  const counts = useMemo(() => {
    return {
      ALL: campaignSummaries.length,
      SUBMITTED: campaignSummaries.filter((c) => c.clipsCount > 0).length,
      AWAITING_CLIP: campaignSummaries.filter(
        (c) => c.clipsCount === 0 && c.campaignStatus !== "COMPLETED" && c.campaignStatus !== "CANCELLED"
      ).length,
      NEEDS_ACTION: campaignSummaries.filter(
        (c) => c.changesRequestedCount > 0 || c.needsUrlCount > 0
      ).length,
      VERIFIED: campaignSummaries.filter((c) => c.verifiedCount > 0).length,
      COMPLETED: campaignSummaries.filter((c) => c.campaignStatus === "COMPLETED").length,
    };
  }, [campaignSummaries]);

  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return campaignSummaries.filter((c) => {
      if (statusFilter === "SUBMITTED" && c.clipsCount === 0) return false;
      if (
        statusFilter === "AWAITING_CLIP" &&
        !(c.clipsCount === 0 && c.campaignStatus !== "COMPLETED" && c.campaignStatus !== "CANCELLED")
      ) {
        return false;
      }
      if (statusFilter === "NEEDS_ACTION" && c.changesRequestedCount === 0 && c.needsUrlCount === 0) {
        return false;
      }
      if (statusFilter === "VERIFIED" && c.verifiedCount === 0) return false;
      if (statusFilter === "COMPLETED" && c.campaignStatus !== "COMPLETED") return false;

      if (platformFilter !== "ALL" && c.socialPlatform !== platformFilter) return false;

      if (q) {
        const hay = `${c.title} ${c.category} ${c.creator?.name || ""} ${c.creator?.username || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [campaignSummaries, statusFilter, platformFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredCampaigns.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCampaigns = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCampaigns.slice(start, start + PAGE_SIZE);
  }, [filteredCampaigns, safePage]);

  const totalOverviewStats = useMemo(() => {
    return campaignSummaries.reduce(
      (acc, c) => {
        acc.clips += c.clipsCount;
        acc.views += c.combinedVerifiedViews;
        acc.earnedPaise += c.combinedEarnedPaise;
        return acc;
      },
      { clips: 0, views: 0, earnedPaise: 0 }
    );
  }, [campaignSummaries]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-[-0.05em] text-neutral-900">My Submissions</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Select a joined campaign to view all your submitted clips, add new clips, and track combined payouts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="icon-button"
            title="Refresh campaigns"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-navy" : "text-navy"} />
          </button>
          <Link
            href="/editor/campaigns"
            className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-bold text-white hover:bg-navy/90 transition"
          >
            Browse Open Campaigns
          </Link>
        </div>
      </div>

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-navy/10 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
            Joined Campaigns
          </span>
          <span className="text-xl font-black text-neutral-900 mt-1 block">
            {campaignSummaries.length}
          </span>
        </div>
        <div className="rounded-2xl border border-navy/10 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
            Total Clips Submitted
          </span>
          <span className="text-xl font-black text-navy mt-1 block">
            {totalOverviewStats.clips}
          </span>
        </div>
        <div className="rounded-2xl border border-navy/10 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
            Combined Verified Views
          </span>
          <span className="text-xl font-black text-neutral-900 mt-1 block">
            {totalOverviewStats.views.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="rounded-2xl border border-navy/10 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
            Total Verified Earnings
          </span>
          <span className="text-xl font-black text-emerald-600 mt-1 block">
            {formatInrFromPaise(totalOverviewStats.earnedPaise)}
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
          <AlertCircle size={16} /> {errorMessage}
        </div>
      )}

      {/* Filter Tabs + Search + Platform Filter */}
      <div className="rounded-2xl border border-navy/10 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: "All Campaigns" },
                { key: "SUBMITTED", label: "Submitted" },
                { key: "AWAITING_CLIP", label: "Awaiting Clip" },
                { key: "NEEDS_ACTION", label: "Needs Action" },
                { key: "VERIFIED", label: "Verified" },
                { key: "COMPLETED", label: "Completed" },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setStatusFilter(key);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition border ${
                  statusFilter === key
                    ? "bg-navy text-white border-navy shadow-xs"
                    : "bg-surface text-neutral-600 border-navy/10 hover:bg-neutral-100"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                    statusFilter === key ? "bg-white/20 text-white" : "bg-white text-neutral-500"
                  }`}
                >
                  {counts[key]}
                </span>
              </button>
            ))}
          </div>

          {/* Search & Platform Select */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <select
              aria-label="Filter by platform"
              value={platformFilter}
              onChange={(e) => {
                setPlatformFilter(e.target.value as PlatformFilter);
                setCurrentPage(1);
              }}
              className="rounded-full border border-navy/10 bg-surface px-3.5 py-1.5 text-xs font-bold text-neutral-700 outline-none focus:border-navy"
            >
              <option value="ALL">All Platforms</option>
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
            </select>

            <div className="relative flex-1 sm:w-64">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search campaign or brand..."
                className="w-full rounded-full border border-navy/10 bg-surface pl-9 pr-4 py-1.5 text-xs font-medium outline-none focus:border-navy"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Campaign List */}
      {filteredCampaigns.length === 0 ? (
        <div className="rounded-2xl border border-navy/10 bg-white p-12 text-center shadow-sm space-y-2">
          <Layers size={28} className="mx-auto text-neutral-300" />
          <h3 className="text-base font-black text-neutral-900">
            {campaignSummaries.length === 0 ? "No joined campaigns yet" : "No matching campaigns"}
          </h3>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            {campaignSummaries.length === 0
              ? "Apply to an open campaign in Browse Campaigns. Once approved by the brand, your campaigns will appear here."
              : "Try clearing your search text or changing the status/platform filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedCampaigns.map((camp) => {
            const canAddClip =
              camp.campaignStatus !== "COMPLETED" && camp.campaignStatus !== "CANCELLED";
            const brandName = camp.creator?.name || "Brand";
            const showLogo = Boolean(camp.creator?.avatarUrl && !brokenLogos[camp.campaignId]);

            return (
              <div
                key={camp.campaignId}
                onClick={() => router.push(`/editor/submissions/${camp.campaignId}`)}
                className="group cursor-pointer rounded-2xl border border-navy/10 bg-white p-5 shadow-sm hover:border-navy/35 hover:shadow-md transition flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                {/* Left: Brand & Campaign Info */}
                <div className="flex items-start gap-3.5 min-w-0">
                  {showLogo ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={camp.creator!.avatarUrl!}
                      alt={brandName}
                      onError={() =>
                        setBrokenLogos((prev) => ({ ...prev, [camp.campaignId]: true }))
                      }
                      className="h-11 w-11 shrink-0 rounded-xl object-cover border border-black/10 bg-white"
                    />
                  ) : (
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy text-xs font-black text-white">
                      {brandName.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-neutral-900 group-hover:text-navy transition truncate">
                        {camp.title}
                      </h3>
                      <StatusBadge status={camp.campaignStatus} />
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[10px] font-bold text-neutral-700 border border-navy/10">
                        {camp.socialPlatform === "YouTube" ? (
                          <Youtube size={11} className="text-red-600" />
                        ) : (
                          <Instagram size={11} className="text-pink-600" />
                        )}
                        {camp.socialPlatform}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <span className="font-semibold text-neutral-700">{brandName}</span>
                      <span>•</span>
                      <span>{camp.category}</span>
                      {camp.rateVal !== "0.00" && (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-navy">₹{camp.rateVal} / 1k views</span>
                        </>
                      )}
                      {camp.videoUrl && (
                        <>
                          <span>•</span>
                          <a
                            href={camp.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-bold text-navy hover:underline"
                          >
                            <Video size={11} /> Raw Footage <ExternalLink size={10} />
                          </a>
                        </>
                      )}
                    </div>

                    {/* Action / Status Callout Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {camp.clipsCount === 0 && canAddClip && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                          <PlusCircle size={10} /> Ready for first clip
                        </span>
                      )}
                      {camp.changesRequestedCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                          <Clock size={10} /> {camp.changesRequestedCount} revision
                          {camp.changesRequestedCount === 1 ? "" : "s"} requested
                        </span>
                      )}
                      {camp.needsUrlCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200">
                          <ExternalLink size={10} /> {camp.needsUrlCount} approved clip
                          {camp.needsUrlCount === 1 ? "" : "s"} awaiting live URL
                        </span>
                      )}
                      {camp.inReviewCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold text-neutral-600">
                          {camp.inReviewCount} in review
                        </span>
                      )}
                      {camp.verifiedCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 size={10} /> {camp.verifiedCount} verified
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Metrics + Open Details Button */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-5 border-t lg:border-t-0 pt-3 lg:pt-0 border-navy/5 shrink-0">
                  <div className="flex items-center gap-5 text-xs">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-neutral-400">
                        Clips
                      </span>
                      <span className="inline-flex items-center gap-1 font-black text-neutral-900">
                        <Layers size={12} className="text-navy" /> {camp.clipsCount}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold uppercase text-neutral-400">
                        Verified Views
                      </span>
                      <span className="inline-flex items-center gap-1 font-black text-navy">
                        <Eye size={12} /> {camp.combinedVerifiedViews.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold uppercase text-neutral-400">
                        Earned / Cap
                      </span>
                      <span className="font-black text-emerald-600">
                        {formatInrFromPaise(camp.combinedEarnedPaise)}{" "}
                        <span className="font-semibold text-neutral-400">
                          / ₹{camp.slotCapMajor.toLocaleString("en-IN")}
                        </span>
                      </span>
                    </div>
                  </div>

                  <Link
                    href={
                      camp.clipsCount === 0 && canAddClip
                        ? `/editor/submissions/${camp.campaignId}?newClip=1`
                        : `/editor/submissions/${camp.campaignId}`
                    }
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-navy/90 transition shrink-0"
                  >
                    <span>{camp.clipsCount === 0 && canAddClip ? "Submit Clip" : "View Clips"}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {filteredCampaigns.length > PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-navy/10 bg-white px-4 py-3 text-xs">
          <span className="font-semibold text-neutral-500">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filteredCampaigns.length)} of {filteredCampaigns.length}{" "}
            campaigns
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-full border border-navy/15 px-3 py-1.5 font-bold text-neutral-700 hover:bg-surface disabled:opacity-40"
            >
              <ChevronLeft size={14} /> Prev
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`h-8 w-8 rounded-full text-xs font-bold transition ${
                  safePage === pageNum
                    ? "bg-navy text-white shadow-xs"
                    : "text-neutral-600 hover:bg-surface"
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-full border border-navy/15 px-3 py-1.5 font-bold text-neutral-700 hover:bg-surface disabled:opacity-40"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
