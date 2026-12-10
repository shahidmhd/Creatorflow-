"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CircleDot, Clock, Send, AlertCircle, Loader2, Users, Eye, Sparkles, Instagram, Youtube, Video, ExternalLink, Download, Scissors } from "lucide-react";
import { api, ApiError } from "@/app/api";
import { CampaignDummyThumbnail } from "@/app/components";

interface CampaignDetail {
  id: string;
  title: string;
  description: string;
  thumbnail?: string | null;
  videoUrl?: string | null;
  category: string;
  campaignType?: "CLIPPING" | "UGC" | string;
  socialPlatform: string;
  campaignFund?: number;
  rewardAmount?: number;
  editorRewardPool?: number;
  editorSlots?: number;
  approvedEditorsCount?: number;
  remainingSlots?: number;
  maximumEditorEarning?: number;
  earningPer1000Views?: number;
  minimumViews?: number;
  currency: string;
  deadline: string;
  contentRequirements?: string;
  captionRequirements?: string;
  hashtagRequirements?: string;
  mentionRequirements?: string;
  status: string;
  creator?: {
    name: string;
    username: string;
    avatarUrl?: string | null;
  };
}

interface ApplicationRecord {
  id: string;
  campaignId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";
  message?: string;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Parse **bold** and *italic* cleanly into React nodes without HTML injection
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-neutral-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-neutral-700">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedGuidelines({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-neutral-600">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1.5" />;
        }

        if (line.startsWith("### ")) {
          return (
            <h4
              key={idx}
              className="pt-2 first:pt-0 text-xs font-black uppercase tracking-wider text-navy"
            >
              {renderInlineFormatting(line.slice(4))}
            </h4>
          );
        }

        if (line.startsWith("## ") || line.startsWith("# ")) {
          const text = line.replace(/^#{1,2}\s+/, "");
          return (
            <h3 key={idx} className="pt-2 first:pt-0 text-sm font-black text-neutral-900">
              {renderInlineFormatting(text)}
            </h3>
          );
        }

        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-navy font-black mt-0.5">•</span>
              <span className="flex-1">{renderInlineFormatting(line.slice(2))}</span>
            </div>
          );
        }

        const numberedMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-bold text-navy shrink-0">{numberedMatch[1]}</span>
              <span className="flex-1">{renderInlineFormatting(numberedMatch[2])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export default function EditorCampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [existingApp, setExistingApp] = useState<ApplicationRecord | null>(null);
  const [myClipsCount, setMyClipsCount] = useState(0);
  const [myCombinedViews, setMyCombinedViews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successNotice, setSuccessNotice] = useState("");
  const [imgError, setImgError] = useState(false);
  const [creatorAvatarError, setCreatorAvatarError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setLoading(true);
        // Load campaign
        const campaignData = await api<CampaignDetail>(`/campaigns/${campaignId}`);
        if (isMounted) setCampaign(campaignData);

        // Check if editor has already applied & count existing submitted clips
        try {
          const [myApps, mySubs] = await Promise.all([
            api<ApplicationRecord[]>("/applications/mine"),
            api<
              Array<{
                id: string;
                campaignId: string;
                publishedPost?: { status?: string; verifiedViews?: number } | null;
              }>
            >("/submissions/mine").catch(() => []),
          ]);
          const found = myApps.find((a) => a.campaignId === campaignId);
          if (isMounted && found) {
            setExistingApp(found);
          }
          if (isMounted) {
            const campaignSubs = (mySubs || []).filter((s) => s.campaignId === campaignId);
            setMyClipsCount(campaignSubs.length);
            const totalViews = campaignSubs.reduce((sum, s) => {
              if (s.publishedPost?.status !== "VERIFIED") return sum;
              return sum + (s.publishedPost.verifiedViews || 0);
            }, 0);
            setMyCombinedViews(totalViews);
          }
        } catch {
          // Ignore if unauthenticated
        }
      } catch (err: unknown) {
        if (isMounted) {
          setErrorMessage(err instanceof Error ? err.message : "Failed to load campaign details");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (campaignId) {
      loadData();
    }

    return () => {
      isMounted = false;
    };
  }, [campaignId]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || existingApp) return;

    setSubmitting(true);
    setErrorMessage("");
    setSuccessNotice("");

    try {
      const created = await api<ApplicationRecord>("/applications", {
        method: "POST",
        body: JSON.stringify({ campaignId, message }),
      });
      setExistingApp(created);
      setSuccessNotice("Application submitted successfully! The creator will review your pitch.");
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 409 || err.code === "APPLICATION_ALREADY_EXISTS")) {
        setErrorMessage("You have already applied to this campaign.");
        setExistingApp({
          id: "existing",
          campaignId,
          status: "PENDING",
        });
      } else {
        setErrorMessage(err instanceof Error ? err.message : "Failed to submit application");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="space-y-4">
        <Link href="/editor/campaigns" className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-navy">
          <ArrowLeft size={14} /> Back to discover campaigns
        </Link>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {errorMessage || "Campaign not found"}
        </div>
      </div>
    );
  }

  const totalSlots = campaign.editorSlots || 1;
  const approvedCount = campaign.approvedEditorsCount || 0;
  const remainingSlots = campaign.remainingSlots !== undefined ? campaign.remainingSlots : Math.max(0, totalSlots - approvedCount);

  const maxEarningMajor = Math.floor(
    (campaign.maximumEditorEarning ||
      Math.floor((campaign.editorRewardPool || campaign.rewardAmount || 100000) / totalSlots)) / 100
  );

  const rateVal = campaign.earningPer1000Views
    ? (campaign.earningPer1000Views / 100).toFixed(2)
    : "8.50";

  const isAccepting = campaign.status === "PUBLISHED";
  const slotsFull = remainingSlots === 0;

  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/editor/campaigns" className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-navy">
        <ArrowLeft size={14} /> Back to discover campaigns
      </Link>

      <div className="rounded-2xl border border-navy/10 bg-white overflow-hidden shadow-sm space-y-6">
        {/* Full Campaign Thumbnail or Dummy Image */}
        <div
          className={`relative w-full overflow-hidden bg-neutral-950 ${
            campaign.thumbnail && !imgError ? "flex items-center justify-center" : "aspect-video"
          }`}
        >
          {campaign.thumbnail && !imgError ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={campaign.thumbnail}
              alt={campaign.title}
              onError={() => setImgError(true)}
              className="w-full max-h-[480px] object-contain"
            />
          ) : (
            <CampaignDummyThumbnail
              title={campaign.title}
              category={campaign.category}
              platform={campaign.socialPlatform}
            />
          )}

          <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md border border-white/10 shadow-xs">
            {campaign.socialPlatform === "YouTube" ? (
              <span className="flex items-center gap-1.5">
                <Youtube size={14} className="text-red-500 fill-red-500" />
                <span>YouTube</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Instagram size={14} className="text-pink-400" />
                <span>Instagram</span>
              </span>
            )}
          </div>
        </div>

        <div className="p-6 pt-0 space-y-6">
          {/* Header & Earning Hero */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-navy/10 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {campaign.campaignType === "UGC" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#dbe4ff] px-2.5 py-0.5 text-[10px] font-black text-[#1e3a8a]">
                    <CircleDot size={11} /> Creator · UGC
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#2b52b8] px-2.5 py-0.5 text-[10px] font-black text-white">
                    <Scissors size={11} /> Clipping
                  </span>
                )}
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
                  {campaign.category} • {campaign.socialPlatform}
                </span>
              </div>
              <h1 className="text-2xl font-black text-neutral-900 mt-1">{campaign.title}</h1>
              <div className="flex items-center gap-2 mt-1.5">
                {campaign.creator?.avatarUrl && !creatorAvatarError ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={campaign.creator.avatarUrl}
                    alt={campaign.creator?.name || "Brand"}
                    onError={() => setCreatorAvatarError(true)}
                    className="h-6 w-6 shrink-0 rounded-full object-cover border border-black/10 bg-white"
                  />
                ) : (
                  <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy text-[10px] font-black text-white">
                    {campaign.creator?.name?.slice(0, 2).toUpperCase() || "RE"}
                  </div>
                )}
                <p className="text-xs font-semibold text-neutral-500">
                  By {campaign.creator?.name ?? "Brand"} (@{campaign.creator?.username ?? "brand"})
                </p>
              </div>
            </div>

            {/* Editor Earning Card */}
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-right min-w-48 shadow-xs">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Max Editor Earning
              </span>
              <span className="text-2xl font-black text-emerald-700">
                ₹{maxEarningMajor.toLocaleString("en-IN")}
              </span>
              <span className="text-[11px] font-bold text-emerald-600 block mt-1">
                ₹{rateVal} per 1,000 verified views
              </span>
            </div>
          </div>

          {/* Slot & View Metrics Bar (shows slots left, rate & min views — no funds left) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-surface p-4 text-xs font-medium">
            <div>
              <span className="block text-[10px] font-bold uppercase text-neutral-400">Slots Left</span>
              <span className={`text-sm font-black ${slotsFull ? "text-red-600" : "text-emerald-600"}`}>
                {remainingSlots} of {totalSlots} left
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-neutral-400">Total Slots</span>
              <span className="text-sm font-black text-neutral-900">{totalSlots} Slots</span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-neutral-400">Payout Rate</span>
              <span className="text-sm font-black text-navy">₹{rateVal} / 1k views</span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-neutral-400">Minimum Views</span>
              <span className="text-sm font-black text-neutral-900">
                {campaign.minimumViews ? campaign.minimumViews.toLocaleString() : "0"}
              </span>
            </div>
          </div>

          {/* Campaign Brief */}
          <div>
            <h2 className="text-sm font-black text-neutral-900 uppercase tracking-wider mb-2">Campaign Brief</h2>
            <p className="text-sm leading-6 text-neutral-600">{campaign.description}</p>
          </div>

          {/* Raw Footage / Asset Pack Link (Google Drive / Dropbox / Frame.io) */}
          <div className="rounded-2xl border border-navy/15 bg-gradient-to-br from-white via-sky-50/20 to-sky-100/30 p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy text-white shadow-xs">
                  <Video size={20} />
                </div>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-neutral-900 uppercase tracking-wider">
                      {campaign.campaignType === "UGC" ? "Product Brief / Asset Pack Link" : "Asset Pack Link"}
                    </h3>
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-800 border border-sky-200">
                      Google Drive / Video / Frame.io
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    {campaign.videoUrl
                      ? "Download source clips, footage, and brand asset pack to create your edit."
                      : "No external footage link was attached to this campaign. Check creative guidelines below."}
                  </p>
                </div>
              </div>

              {campaign.videoUrl ? (
                <a
                  href={campaign.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-navy/90 hover:shadow transition shrink-0"
                >
                  <Video size={14} />
                  <span>Open Footage Link</span>
                  <ExternalLink size={13} />
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-100 px-3 py-1.5 text-xs font-bold text-neutral-400 shrink-0">
                  Not Provided
                </span>
              )}
            </div>

            {campaign.videoUrl && (
              <div className="mt-3.5 pt-3 border-t border-navy/10 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-neutral-400 shrink-0">Source Link:</span>
                <a
                  href={campaign.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate max-w-full font-mono text-xs text-navy font-semibold hover:underline"
                >
                  {campaign.videoUrl}
                </a>
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3 rounded-xl bg-surface p-5 text-xs leading-5">
            <div className="md:col-span-2 space-y-2">
              <span className="font-black uppercase tracking-wider text-neutral-800 block">
                Content Requirements
              </span>
              {campaign.contentRequirements?.trim() ? (
                <FormattedGuidelines content={campaign.contentRequirements} />
              ) : (
                <p className="text-neutral-500">Standard campaign guidelines apply.</p>
              )}
            </div>
            <div className="space-y-1.5 border-t md:border-t-0 md:border-l border-navy/10 pt-3 md:pt-0 md:pl-4">
              <span className="font-black uppercase tracking-wider text-neutral-800 block">
                Hashtags &amp; Mentions
              </span>
              <p className="text-neutral-600 whitespace-pre-line">
                {campaign.hashtagRequirements || "None required"} • {campaign.mentionRequirements || "None required"}
              </p>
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

          {/* Application Form or Status */}
          <div className="border-t border-navy/10 pt-5">
            {!isAccepting ? (
              <div className="rounded-2xl bg-amber-50 p-5 text-center space-y-2 border border-amber-200">
                <Clock size={24} className="mx-auto text-amber-600" />
                <h3 className="text-base font-black text-amber-900">Campaign Not Accepting Applications</h3>
                <p className="text-xs text-amber-700 max-w-md mx-auto">
                  This campaign status is {campaign.status}. Only published, active campaigns can accept editor applications.
                </p>
              </div>
            ) : existingApp ? (
              <div className="rounded-2xl bg-emerald-50 p-5 text-center space-y-2 border border-emerald-200">
                <CheckCircle2 size={24} className="mx-auto text-emerald-600" />
                <h3 className="text-base font-black text-emerald-900">
                  Application {existingApp.status === "PENDING" ? "Submitted" : existingApp.status}!
                </h3>
                <p className="text-xs text-emerald-700 max-w-md mx-auto">
                  {existingApp.status === "PENDING" &&
                    "The creator is reviewing your pitch. Once approved, you can create and submit your content directly."}
                  {existingApp.status === "APPROVED" &&
                    `Your slot is approved! You can submit multiple clips for this campaign (${myClipsCount} clip${myClipsCount === 1 ? "" : "s"} submitted · ${myCombinedViews.toLocaleString("en-IN")} verified views so far).`}
                  {existingApp.status === "REJECTED" &&
                    "Your application was not selected for this campaign."}
                  {existingApp.status === "WITHDRAWN" &&
                    "You withdrew your application from this campaign."}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  {campaign.videoUrl && (
                    <a
                      href={campaign.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-navy px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-navy/90 transition"
                    >
                      <Video size={13} /> Access Raw Footage <ExternalLink size={12} />
                    </a>
                  )}
                  {existingApp.status === "APPROVED" && (
                    <Link
                      href={`/editor/submissions/${campaign.id}?newClip=1`}
                      className="inline-block rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
                    >
                      {myClipsCount > 0 ? "Submit Another Clip" : "Submit First Clip"}
                    </Link>
                  )}
                  <Link
                    href={`/editor/submissions/${campaign.id}`}
                    className="inline-block rounded-full border border-emerald-600/30 bg-white px-5 py-2 text-xs font-bold text-emerald-700 shadow-sm hover:bg-emerald-50 transition"
                  >
                    View Campaign Clips ({myClipsCount})
                  </Link>
                </div>
              </div>
            ) : slotsFull ? (
              <div className="rounded-2xl bg-neutral-100 p-5 text-center space-y-2 border border-neutral-200">
                <Users size={24} className="mx-auto text-neutral-400" />
                <h3 className="text-base font-black text-neutral-700">Editor Slots Filled</h3>
                <p className="text-xs text-neutral-500 max-w-md mx-auto">
                  All {totalSlots} approved editor slots for this campaign have been taken. Check out other open campaigns on the marketplace.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black text-neutral-900">Apply for an Editor Slot</h2>
                  <span className="text-xs font-bold text-emerald-600">{remainingSlots} of {totalSlots} slots remaining</span>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">Your Pitch / Experience</label>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    disabled={submitting}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell the creator why you're a great fit (relevant edits, turnaround speed, style)..."
                    className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2.5 text-sm outline-none focus:border-navy disabled:opacity-50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-navy/90 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={15} /> Apply for Slot
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
