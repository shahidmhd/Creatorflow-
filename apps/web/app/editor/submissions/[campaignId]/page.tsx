"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Instagram,
  Link as LinkIcon,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Video,
  Youtube,
} from "lucide-react";
import { api, formatInrFromPaise } from "@/app/api";
import { StatusBadge } from "@/app/components";

interface CampaignCreator {
  id?: string;
  name: string;
  username?: string;
  avatarUrl?: string | null;
}

interface ClipSubmission {
  id: string;
  campaignId: string;
  contentUrl: string;
  caption?: string;
  notes?: string;
  feedback?: string;
  status: "DRAFT" | "SUBMITTED" | "CHANGES_REQUESTED" | "APPROVED" | "REJECTED";
  submittedAt?: string;
  createdAt?: string;
  campaign: {
    id: string;
    title: string;
    status?: string;
    category?: string;
    rewardAmount: number;
    campaignFund?: number;
    editorRewardPool?: number;
    editorSlots?: number;
    maximumEditorEarning?: number;
    earningPer1000Views?: number;
    socialPlatform?: string;
    videoUrl?: string | null;
    creator?: CampaignCreator;
  };
  publishedPost?: {
    id: string;
    postUrl: string;
    verifiedViews?: number;
    status: "PENDING_VERIFICATION" | "VERIFIED" | "REJECTED";
    reward?: {
      id: string;
      netAmount: number;
      grossAmount: number;
      platformFee: number;
      status: string;
      verifiedViews: number;
    } | null;
  } | null;
}

interface ApprovedApplication {
  id: string;
  campaignId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";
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
    creator?: CampaignCreator;
  };
}

type ClipFilter =
  | "ALL"
  | "SUBMITTED"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "NEEDS_URL"
  | "VERIFIED"
  | "REJECTED";

const CLIPS_PAGE_SIZE = 5;

export default function EditorCampaignSubmissionsDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-navy" />
        </div>
      }
    >
      <EditorCampaignSubmissionsContent />
    </Suspense>
  );
}

function EditorCampaignSubmissionsContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const campaignId = params.campaignId as string;
  const openNewOnLoad = searchParams.get("newClip") === "1";

  const [clips, setClips] = useState<ClipSubmission[]>([]);
  const [application, setApplication] = useState<ApprovedApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successNotice, setSuccessNotice] = useState("");
  const [logoError, setLogoError] = useState(false);

  // Filter & Pagination for clips
  const [clipFilter, setClipFilter] = useState<ClipFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // New clip / revision form
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubmissionId, setEditingSubmissionId] = useState<string | null>(null);
  const [contentUrlInput, setContentUrlInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [submittingContent, setSubmittingContent] = useState(false);

  // Live Post URL submitter per clip
  const [postUrlInput, setPostUrlInput] = useState<Record<string, string>>({});
  const [submittingPostId, setSubmittingPostId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      const [subsRes, appsRes] = await Promise.all([
        api<ClipSubmission[]>("/submissions/mine").catch(() => []),
        api<ApprovedApplication[]>("/applications/mine").catch(() => []),
      ]);
      const matchingClips = (subsRes || []).filter((s) => s.campaignId === campaignId);
      const matchingApp = (appsRes || []).find(
        (a) => a.campaignId === campaignId && a.status === "APPROVED"
      ) || null;

      setClips(matchingClips);
      setApplication(matchingApp);

      if (
        openNewOnLoad &&
        matchingApp &&
        matchingApp.campaign.status !== "COMPLETED" &&
        matchingApp.campaign.status !== "CANCELLED"
      ) {
        setModalOpen(true);
        setEditingSubmissionId(null);
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load campaign clips");
    } finally {
      setLoading(false);
    }
  }, [campaignId, openNewOnLoad]);

  useEffect(() => {
    if (campaignId) {
      fetchData();
    }
  }, [campaignId, fetchData]);

  const campaignMeta = application?.campaign || clips[0]?.campaign || null;

  const canSubmitMore = Boolean(
    application &&
      campaignMeta &&
      campaignMeta.status !== "COMPLETED" &&
      campaignMeta.status !== "CANCELLED"
  );

  const openNewClipForm = () => {
    setModalOpen(true);
    setEditingSubmissionId(null);
    setContentUrlInput("");
    setCaptionInput("");
    setNotesInput("");
    setErrorMessage("");
  };

  const openRevisionForm = (clip: ClipSubmission) => {
    setModalOpen(true);
    setEditingSubmissionId(clip.id);
    setContentUrlInput(clip.contentUrl);
    setCaptionInput(clip.caption || "");
    setNotesInput(clip.notes || "");
    setErrorMessage("");
  };

  const handleSubmitClip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingContent) return;

    setSubmittingContent(true);
    setErrorMessage("");
    setSuccessNotice("");

    try {
      await api("/submissions", {
        method: "POST",
        body: JSON.stringify({
          campaignId,
          ...(editingSubmissionId ? { submissionId: editingSubmissionId } : {}),
          contentUrl: contentUrlInput,
          caption: captionInput,
          notes: notesInput,
        }),
      });
      setSuccessNotice(
        editingSubmissionId
          ? "Revised clip uploaded successfully! The brand will review it."
          : "New clip submitted successfully! You can add more clips or track approval below."
      );
      setModalOpen(false);
      setEditingSubmissionId(null);
      setContentUrlInput("");
      setCaptionInput("");
      setNotesInput("");
      setCurrentPage(1);
      await fetchData();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to submit clip");
    } finally {
      setSubmittingContent(false);
    }
  };

  const handlePostSubmit = async (subId: string) => {
    const url = postUrlInput[subId]?.trim();
    if (!url || submittingPostId) return;

    setSubmittingPostId(subId);
    setErrorMessage("");
    setSuccessNotice("");

    try {
      await api("/published-posts", {
        method: "POST",
        body: JSON.stringify({
          submissionId: subId,
          postUrl: url,
          platform: campaignMeta?.socialPlatform || "Instagram",
        }),
      });
      setSuccessNotice("Published post URL submitted! Awaiting brand view verification.");
      await fetchData();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to submit post URL");
    } finally {
      setSubmittingPostId(null);
    }
  };

  // Chronological numbering (#1 = earliest clip)
  const clipNumberById = useMemo(() => {
    const map = new Map<string, number>();
    const oldestFirst = [...clips].sort(
      (a, b) =>
        new Date(a.createdAt || a.submittedAt || 0).getTime() -
        new Date(b.createdAt || b.submittedAt || 0).getTime()
    );
    oldestFirst.forEach((c, idx) => map.set(c.id, idx + 1));
    return map;
  }, [clips]);

  const combinedStats = useMemo(() => {
    let verifiedViews = 0;
    let earnedPaise = 0;
    for (const c of clips) {
      if (c.publishedPost?.status === "VERIFIED") {
        verifiedViews += c.publishedPost.verifiedViews ?? c.publishedPost.reward?.verifiedViews ?? 0;
        if (c.publishedPost.reward && c.publishedPost.reward.status !== "CANCELLED") {
          earnedPaise += c.publishedPost.reward.netAmount || 0;
        }
      }
    }
    const slotCapMinor =
      campaignMeta?.maximumEditorEarning ||
      Math.floor(
        ((campaignMeta?.editorRewardPool || campaignMeta?.rewardAmount || 0) /
          (campaignMeta?.editorSlots || 1))
      );

    return {
      verifiedViews,
      earnedPaise,
      slotCapMajor: Math.floor(slotCapMinor / 100),
      rateVal: campaignMeta?.earningPer1000Views
        ? (campaignMeta.earningPer1000Views / 100).toFixed(2)
        : "0.00",
    };
  }, [clips, campaignMeta]);

  const clipCounts = useMemo(() => {
    return {
      ALL: clips.length,
      SUBMITTED: clips.filter((c) => c.status === "SUBMITTED").length,
      CHANGES_REQUESTED: clips.filter((c) => c.status === "CHANGES_REQUESTED").length,
      APPROVED: clips.filter((c) => c.status === "APPROVED").length,
      NEEDS_URL: clips.filter((c) => c.status === "APPROVED" && !c.publishedPost).length,
      VERIFIED: clips.filter((c) => c.publishedPost?.status === "VERIFIED").length,
      REJECTED: clips.filter((c) => c.status === "REJECTED").length,
    };
  }, [clips]);

  const filteredClips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clips.filter((c) => {
      if (clipFilter === "SUBMITTED" && c.status !== "SUBMITTED") return false;
      if (clipFilter === "CHANGES_REQUESTED" && c.status !== "CHANGES_REQUESTED") return false;
      if (clipFilter === "APPROVED" && c.status !== "APPROVED") return false;
      if (clipFilter === "NEEDS_URL" && !(c.status === "APPROVED" && !c.publishedPost)) return false;
      if (clipFilter === "VERIFIED" && c.publishedPost?.status !== "VERIFIED") return false;
      if (clipFilter === "REJECTED" && c.status !== "REJECTED") return false;

      if (q) {
        const hay = `${c.caption || ""} ${c.notes || ""} ${c.contentUrl} ${c.publishedPost?.postUrl || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [clips, clipFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredClips.length / CLIPS_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedClips = useMemo(() => {
    const start = (safePage - 1) * CLIPS_PAGE_SIZE;
    return filteredClips.slice(start, start + CLIPS_PAGE_SIZE);
  }, [filteredClips, safePage]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy" />
      </div>
    );
  }

  if (!campaignMeta) {
    return (
      <div className="space-y-4">
        <Link
          href="/editor/submissions"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-navy"
        >
          <ArrowLeft size={14} /> Back to My Submissions
        </Link>
        <div className="rounded-2xl border border-navy/10 bg-white p-10 text-center space-y-2 shadow-sm">
          <p className="text-base font-black text-neutral-900">Campaign submissions not found</p>
          <p className="text-xs text-neutral-500">
            You don&apos;t have an approved slot or submitted clips for this campaign yet.
          </p>
        </div>
      </div>
    );
  }

  const brandName = campaignMeta.creator?.name || "Brand";
  const showLogo = Boolean(campaignMeta.creator?.avatarUrl && !logoError);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/editor/submissions"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-navy"
        >
          <ArrowLeft size={14} /> Back to My Submissions
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="icon-button"
            title="Refresh clips"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-navy" : "text-navy"} />
          </button>
          <Link
            href={`/editor/campaigns/${campaignId}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 bg-white px-4 py-1.5 text-xs font-bold text-navy hover:bg-surface transition"
          >
            View Campaign Brief <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      {/* Campaign Summary Card */}
      <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            {showLogo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={campaignMeta.creator!.avatarUrl!}
                alt={brandName}
                onError={() => setLogoError(true)}
                className="h-12 w-12 shrink-0 rounded-xl object-cover border border-black/10 bg-white"
              />
            ) : (
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-navy text-sm font-black text-white">
                {brandName.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-neutral-500">{brandName}</span>
                {campaignMeta.category && (
                  <span className="text-xs text-neutral-400">• {campaignMeta.category}</span>
                )}
                {campaignMeta.status && <StatusBadge status={campaignMeta.status} />}
                <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[10px] font-bold text-neutral-700 border border-navy/10">
                  {campaignMeta.socialPlatform === "YouTube" ? (
                    <Youtube size={11} className="text-red-600" />
                  ) : (
                    <Instagram size={11} className="text-pink-600" />
                  )}
                  {campaignMeta.socialPlatform || "Instagram"}
                </span>
              </div>
              <h1 className="text-2xl font-black tracking-[-0.04em] text-neutral-900">
                {campaignMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {campaignMeta.videoUrl && (
              <a
                href={campaignMeta.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-navy/20 bg-surface px-4 py-2 text-xs font-bold text-navy hover:bg-navy-soft transition"
              >
                <Video size={13} /> Raw Footage <ExternalLink size={11} />
              </a>
            )}
            {canSubmitMore && (
              <button
                type="button"
                onClick={openNewClipForm}
                className="inline-flex items-center gap-1.5 rounded-full bg-navy px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-navy/90 transition"
              >
                <PlusCircle size={14} /> {clips.length > 0 ? "Submit Another Clip" : "Submit First Clip"}
              </button>
            )}
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="rounded-xl border border-navy/10 bg-surface/60 p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Submitted Clips
            </span>
            <span className="text-base font-black text-neutral-900">{clips.length}</span>
          </div>

          <div className="rounded-xl border border-navy/10 bg-surface/60 p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Combined Verified Views
            </span>
            <span className="text-base font-black text-navy">
              {combinedStats.verifiedViews.toLocaleString("en-IN")} views
            </span>
          </div>

          <div className="rounded-xl border border-navy/10 bg-surface/60 p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Combined Earned / Cap
            </span>
            <span className="text-base font-black text-emerald-600">
              {formatInrFromPaise(combinedStats.earnedPaise)}{" "}
              <span className="text-xs font-semibold text-neutral-400">
                / ₹{combinedStats.slotCapMajor.toLocaleString("en-IN")}
              </span>
            </span>
          </div>

          <div className="rounded-xl border border-navy/10 bg-surface/60 p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              View Reward Rate
            </span>
            <span className="text-base font-black text-neutral-900">
              {combinedStats.rateVal !== "0.00" ? `₹${combinedStats.rateVal} / 1k` : "Verified Views"}
            </span>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
          <AlertCircle size={16} /> {errorMessage}
        </div>
      )}

      {successNotice && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800 border border-emerald-200">
          <CheckCircle2 size={16} /> {successNotice}
        </div>
      )}

      {/* Submit New Clip / Revise Clip Drawer */}
      {modalOpen && (
        <div className="rounded-2xl border border-navy/25 bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-navy/10 pb-3">
            <div>
              <h3 className="text-base font-bold text-neutral-900">
                {editingSubmissionId ? "Resubmit Revised Clip" : "Submit New Clip"}
              </h3>
              <p className="text-xs text-neutral-400">{campaignMeta.title}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditingSubmissionId(null);
              }}
              className="text-xs font-bold text-neutral-400 hover:text-neutral-700"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmitClip} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Clip Content URL *
              </label>
              <input
                required
                type="url"
                value={contentUrlInput}
                onChange={(e) => setContentUrlInput(e.target.value)}
                placeholder="https://cloudinary.com/... or Google Drive public link"
                className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2 text-sm outline-none focus:border-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Proposed Caption
              </label>
              <textarea
                rows={2}
                value={captionInput}
                onChange={(e) => setCaptionInput(e.target.value)}
                placeholder="Include hashtags and mentions..."
                className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2 text-sm outline-none focus:border-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Editor Notes
              </label>
              <textarea
                rows={2}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Any comments or turnaround context..."
                className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2 text-sm outline-none focus:border-navy"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingSubmissionId(null);
                }}
                className="rounded-full border border-neutral-200 px-4 py-2 text-xs font-bold text-neutral-600 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingContent}
                className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2 text-xs font-bold text-white hover:bg-navy/90 transition disabled:opacity-50"
              >
                {submittingContent ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Send size={13} />
                )}
                {editingSubmissionId ? "Resubmit Clip" : "Submit Clip"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clips Filter & Search Bar */}
      <div className="rounded-2xl border border-navy/10 bg-white p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: "All Clips" },
                { key: "SUBMITTED", label: "In Review" },
                { key: "CHANGES_REQUESTED", label: "Revisions" },
                { key: "NEEDS_URL", label: "Needs Post URL" },
                { key: "VERIFIED", label: "Verified" },
                { key: "REJECTED", label: "Rejected" },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setClipFilter(key);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition border ${
                  clipFilter === key
                    ? "bg-navy text-white border-navy shadow-xs"
                    : "bg-surface text-neutral-600 border-navy/10 hover:bg-neutral-100"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                    clipFilter === key ? "bg-white/20 text-white" : "bg-white text-neutral-500"
                  }`}
                >
                  {clipCounts[key]}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search caption or URL..."
              className="w-full rounded-full border border-navy/10 bg-surface pl-9 pr-4 py-1.5 text-xs font-medium outline-none focus:border-navy"
            />
          </div>
        </div>
      </div>

      {/* Clips List */}
      {filteredClips.length === 0 ? (
        <div className="rounded-2xl border border-navy/10 bg-white p-12 text-center shadow-sm space-y-3">
          <p className="text-sm font-bold text-neutral-800">
            {clips.length === 0 ? "No clips submitted for this campaign yet" : "No clips match this filter"}
          </p>
          <p className="text-xs text-neutral-500">
            {clips.length === 0
              ? "Click Submit First Clip above to upload your edited clip for brand approval."
              : "Try switching filter tabs or clearing your search query."}
          </p>
          {clips.length === 0 && canSubmitMore && !modalOpen && (
            <button
              type="button"
              onClick={openNewClipForm}
              className="inline-flex items-center gap-1.5 rounded-full bg-navy px-5 py-2 text-xs font-bold text-white hover:bg-navy/90 transition"
            >
              <PlusCircle size={13} /> Submit First Clip
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedClips.map((sub) => {
            const rewardEarnedPaise = sub.publishedPost?.reward
              ? sub.publishedPost.reward.netAmount
              : null;
            const rewardStatus = sub.publishedPost?.reward?.status;
            const clipNum = clipNumberById.get(sub.id) ?? 1;

            return (
              <div
                key={sub.id}
                className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-navy/10 px-2.5 py-0.5 text-[11px] font-black text-navy">
                        Clip #{clipNum}
                      </span>
                      <StatusBadge status={sub.status} />
                      {(sub.submittedAt || sub.createdAt) && (
                        <span className="text-xs text-neutral-400">
                          Submitted{" "}
                          {new Date(sub.submittedAt || sub.createdAt!).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                    {sub.notes && (
                      <p className="text-xs text-neutral-500 mt-1">Notes: {sub.notes}</p>
                    )}
                  </div>

                  {rewardEarnedPaise !== null && (
                    <div className="text-right">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                        Clip Payout Share
                      </span>
                      <span className="text-base font-black text-emerald-600">
                        {formatInrFromPaise(rewardEarnedPaise)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-surface p-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <a
                    href={sub.contentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-navy hover:underline inline-flex items-center gap-1.5 truncate"
                  >
                    <ExternalLink size={13} className="shrink-0" />
                    <span className="truncate">{sub.contentUrl}</span>
                  </a>
                  {sub.caption && (
                    <span className="text-neutral-500 shrink-0">
                      Caption: &ldquo;{sub.caption}&rdquo;
                    </span>
                  )}
                </div>

                {sub.status === "CHANGES_REQUESTED" && (
                  <div className="rounded-xl bg-amber-50 p-4 border border-amber-200 text-xs space-y-3">
                    <div className="text-amber-900 font-bold">
                      Changes Requested:{" "}
                      <span className="font-normal text-amber-800">
                        {sub.feedback || "Revisions required."}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openRevisionForm(sub)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-800"
                    >
                      <RefreshCw size={12} /> Resubmit Revised Content
                    </button>
                  </div>
                )}

                {sub.status === "APPROVED" && (
                  <div className="rounded-xl border border-dashed border-navy/20 p-4 space-y-3 bg-navy-soft/20">
                    <div className="flex items-center gap-2 text-xs font-bold text-navy">
                      <Sparkles size={14} /> Published Live Link &amp; Verification
                    </div>

                    {sub.publishedPost ? (
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold bg-white border border-navy/10 p-3 rounded-xl text-neutral-800">
                          <div className="flex items-center gap-2 truncate">
                            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                            <span className="text-neutral-400">Post URL:</span>
                            <a
                              href={sub.publishedPost.postUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-navy underline font-mono truncate"
                            >
                              {sub.publishedPost.postUrl}
                            </a>
                            <ExternalLink size={12} className="text-navy shrink-0" />
                          </div>
                          <StatusBadge status={sub.publishedPost.status} />
                        </div>

                        {sub.publishedPost.status === "VERIFIED" ? (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-3">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-xs font-bold text-emerald-950">
                                  Verified Performance &amp; Payout Status
                                </span>
                              </div>
                              <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase">
                                {rewardStatus === "CREDITED"
                                  ? "✓ Paid via UPI"
                                  : rewardStatus === "APPROVED"
                                  ? "Queued for Manual UPI Payout"
                                  : "Pending Brand Approval"}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                              <div>
                                <span className="block text-[10px] font-bold uppercase text-emerald-800/70">
                                  Clip Verified Views
                                </span>
                                <span className="text-base font-black text-emerald-950">
                                  {(sub.publishedPost.verifiedViews || 0).toLocaleString("en-IN")} views
                                </span>
                              </div>
                              <div>
                                <span className="block text-[10px] font-bold uppercase text-emerald-800/70">
                                  Clip Payout Share
                                </span>
                                <span className="text-base font-black text-emerald-700">
                                  {formatInrFromPaise(rewardEarnedPaise ?? 0)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-2.5 rounded-lg font-medium">
                            URL submitted. Awaiting brand view verification to calculate your payout.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs text-neutral-500">
                          Publish this clip on {campaignMeta.socialPlatform || "the platform"}, then paste its public URL below so the brand can verify views.
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 flex items-center gap-2 rounded-xl border border-navy/10 bg-white px-3 py-2 text-xs">
                            <LinkIcon size={14} className="text-neutral-400" />
                            <input
                              placeholder={
                                campaignMeta.socialPlatform === "YouTube"
                                  ? "https://youtube.com/shorts/..."
                                  : "https://instagram.com/reel/..."
                              }
                              value={postUrlInput[sub.id] ?? ""}
                              disabled={submittingPostId === sub.id}
                              onChange={(e) =>
                                setPostUrlInput({ ...postUrlInput, [sub.id]: e.target.value })
                              }
                              className="w-full bg-transparent outline-none disabled:opacity-50"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handlePostSubmit(sub.id)}
                            disabled={submittingPostId === sub.id || !postUrlInput[sub.id]?.trim()}
                            className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy/90 transition disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                          >
                            {submittingPostId === sub.id ? (
                              <>
                                <Loader2 size={12} className="animate-spin" /> Submitting...
                              </>
                            ) : (
                              "Submit Post URL"
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Clips Pagination */}
      {filteredClips.length > CLIPS_PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-navy/10 bg-white px-4 py-3 text-xs">
          <span className="font-semibold text-neutral-500">
            Showing {(safePage - 1) * CLIPS_PAGE_SIZE + 1}–
            {Math.min(safePage * CLIPS_PAGE_SIZE, filteredClips.length)} of {filteredClips.length}{" "}
            clips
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
