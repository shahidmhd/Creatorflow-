"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import {
  CheckCircle2,
  Clock,
  TrendingUp,
  RefreshCw,
  Loader2,
  AlertCircle,
  IndianRupee,
  Phone,
  ExternalLink,
  User,
} from "lucide-react";
import { api, formatInrFromPaise } from "@/app/api";

interface RewardItem {
  id: string;
  verifiedViews: number;
  netAmount: number;
  status: "PENDING" | "APPROVED" | "CREDITED" | "CANCELLED";
  payoutReference?: string | null;
  creditedAt?: string;
  createdAt: string;
  campaign?: {
    id: string;
    title: string;
    socialPlatform?: string;
  };
  publishedPost?: {
    id: string;
    postUrl: string;
    verifiedViews: number;
  };
}

export default function EditorEarningsPage() {
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [upiId, setUpiId] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "CREDITED" | "APPROVED" | "PENDING">("ALL");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [rewardsRes, meRes] = await Promise.all([
        api<{ rewards: RewardItem[]; total: number }>("/rewards/mine").catch(() => ({
          rewards: [] as RewardItem[],
          total: 0,
        })),
        api<{ phoneNumber?: string | null; editorProfile?: { upiId?: string | null } }>("/auth/me").catch(
          () => null
        ),
      ]);
      setRewards(rewardsRes?.rewards || []);
      setUpiId(meRes?.editorProfile?.upiId ?? null);
      setPhoneNumber(meRes?.phoneNumber ?? null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load earnings data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const paidRewards = rewards.filter((r) => r.status === "CREDITED");
  const awaitingUpiRewards = rewards.filter((r) => r.status === "APPROVED");
  const pendingReviewRewards = rewards.filter((r) => r.status === "PENDING");

  const paidViaUpiPaise = paidRewards.reduce((sum, r) => sum + r.netAmount, 0);
  const awaitingUpiPaise = awaitingUpiRewards.reduce((sum, r) => sum + r.netAmount, 0);
  const pendingReviewPaise = pendingReviewRewards.reduce((sum, r) => sum + r.netAmount, 0);
  const totalEarnedPaise = paidViaUpiPaise + awaitingUpiPaise;

  const filteredRewards = rewards.filter((r) => {
    if (filterStatus === "ALL") return true;
    return r.status === filterStatus;
  });

  // Aggregate combined verified views & earnings per campaign across all submitted clips
  const campaignTotals = Array.from(
    rewards
      .filter((r) => r.status !== "CANCELLED" && r.campaign)
      .reduce((map, r) => {
        const key = r.campaign!.id;
        const existing = map.get(key) ?? {
          campaignId: key,
          title: r.campaign!.title,
          platform: r.campaign!.socialPlatform || "Instagram",
          clipsCount: 0,
          totalVerifiedViews: 0,
          totalNetPaise: 0,
        };
        existing.clipsCount += 1;
        existing.totalVerifiedViews += r.verifiedViews || r.publishedPost?.verifiedViews || 0;
        existing.totalNetPaise += r.netAmount || 0;
        map.set(key, existing);
        return map;
      }, new Map<string, { campaignId: string; title: string; platform: string; clipsCount: number; totalVerifiedViews: number; totalNetPaise: number }>())
      .values()
  );

  const statusBadge = (status: RewardItem["status"]) => {
    if (status === "CREDITED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
          <CheckCircle2 size={11} /> Paid via UPI
        </span>
      );
    }
    if (status === "APPROVED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
          <Clock size={11} /> Approved · Queued for UPI
        </span>
      );
    }
    if (status === "CANCELLED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-700">
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
        <Clock size={11} /> Pending Brand Approval
      </span>
    );
  };

  return (
    <div className="space-y-7">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-[-0.04em] text-neutral-900">
            Earnings &amp; Manual UPI Payouts
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Track how much you earned from verified clip views and manual UPI transfers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="icon-button"
            title="Refresh earnings"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-navy" : "text-navy"} />
          </button>
          <Link
            href="/editor/profile"
            className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-bold text-white hover:bg-navy/90 transition"
          >
            <User size={14} /> Update UPI &amp; Phone
          </Link>
        </div>
      </div>

      {/* UPI Payout Info Banner */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs ${
          upiId
            ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        <div className="space-y-1">
          <p className="font-black text-sm flex items-center gap-2">
            <IndianRupee size={15} />
            {upiId ? "Manual UPI Payout Destination" : "Add your UPI ID to receive manual payouts"}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span>
              <strong>UPI ID:</strong>{" "}
              <span className="font-mono font-bold">{upiId || "Not set yet"}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone size={12} /> <strong>Phone:</strong>{" "}
              <span className="font-semibold">{phoneNumber || "Not set yet"}</span>
            </span>
          </div>
        </div>
        <Link
          href="/editor/profile"
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/10 px-4 py-2 text-xs font-bold text-navy hover:bg-neutral-50 shrink-0"
        >
          {upiId ? "Edit Payout Details" : "Set UPI ID Now"}
        </Link>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-800 border border-amber-200">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-navy" />
        </div>
      ) : (
        <>
          {/* 3 Summary Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-neutral-600">Total Verified Earnings</span>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy-soft text-navy">
                  <TrendingUp size={16} />
                </span>
              </div>
              <p className="mt-3 text-3xl font-black tracking-[-0.03em] text-neutral-900">
                {formatInrFromPaise(totalEarnedPaise)}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-400">
                Approved + paid verified clip earnings
              </p>
            </div>

            <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-neutral-600">Awaiting Manual UPI</span>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                  <Clock size={16} />
                </span>
              </div>
              <p className="mt-3 text-3xl font-black tracking-[-0.03em] text-blue-700">
                {formatInrFromPaise(awaitingUpiPaise)}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-400">
                {awaitingUpiRewards.length} approved · {formatInrFromPaise(pendingReviewPaise)} pending brand check
              </p>
            </div>

            <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-neutral-600">Paid via UPI</span>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={16} />
                </span>
              </div>
              <p className="mt-3 text-3xl font-black tracking-[-0.03em] text-emerald-600">
                {formatInrFromPaise(paidViaUpiPaise)}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-400">
                {paidRewards.length} payout{paidRewards.length === 1 ? "" : "s"} settled manually
              </p>
            </div>
          </div>

          {/* Combined All-Clips Campaign Summary */}
          {campaignTotals.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-neutral-900">
                  Combined Views &amp; Earnings by Campaign (All Clips)
                </h2>
                <span className="text-xs font-semibold text-neutral-400">
                  Calculated across all verified clips per campaign
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {campaignTotals.map((ct) => (
                  <div
                    key={ct.campaignId}
                    className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-black text-neutral-900 line-clamp-1">{ct.title}</p>
                      <span className="rounded-full bg-navy/10 px-2 py-0.5 text-[10px] font-bold text-navy shrink-0">
                        {ct.clipsCount} clip{ct.clipsCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1 text-xs border-t border-navy/5">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-neutral-400">
                          Combined Views
                        </span>
                        <span className="font-black text-navy">
                          {ct.totalVerifiedViews.toLocaleString("en-IN")} views
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-bold uppercase text-neutral-400">
                          Total Earned
                        </span>
                        <span className="font-black text-emerald-600">
                          {formatInrFromPaise(ct.totalNetPaise)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-black text-neutral-900">Campaign Earnings Breakdown</h2>
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-navy/10 bg-white p-1 text-xs">
              {(["ALL", "CREDITED", "APPROVED", "PENDING"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`rounded-lg px-3 py-1 font-bold transition ${
                    filterStatus === st
                      ? "bg-navy text-white shadow-sm"
                      : "text-neutral-600 hover:bg-neutral-100"
                  }`}
                >
                  {st === "CREDITED"
                    ? "Paid"
                    : st === "APPROVED"
                    ? "Queued for UPI"
                    : st === "PENDING"
                    ? "Pending"
                    : "All"}
                </button>
              ))}
            </div>
          </div>

          {/* Earnings Table */}
          <div className="rounded-2xl border border-navy/10 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface text-neutral-500 font-bold uppercase tracking-wider border-b border-navy/10">
                  <tr>
                    <th className="p-4">Campaign</th>
                    <th className="p-4">Verified Views</th>
                    <th className="p-4">You Earned</th>
                    <th className="p-4">Payout Status</th>
                    <th className="p-4">UPI Reference / Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredRewards.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-neutral-400">
                        No earnings records match the selected filter yet.
                      </td>
                    </tr>
                  ) : (
                    filteredRewards.map((r) => (
                      <tr key={r.id} className="hover:bg-neutral-50/60 transition">
                        <td className="p-4">
                          <p className="font-bold text-neutral-900">{r.campaign?.title || "Campaign"}</p>
                          {r.publishedPost?.postUrl && (
                            <a
                              href={r.publishedPost.postUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-navy hover:underline mt-0.5"
                            >
                              View published clip <ExternalLink size={10} />
                            </a>
                          )}
                        </td>
                        <td className="p-4 font-bold text-neutral-700">
                          {(r.verifiedViews || 0).toLocaleString("en-IN")} views
                        </td>
                        <td className="p-4 font-black text-emerald-700 text-sm">
                          {formatInrFromPaise(r.netAmount)}
                        </td>
                        <td className="p-4">{statusBadge(r.status)}</td>
                        <td className="p-4 text-neutral-500">
                          {r.payoutReference && (
                            <p className="font-mono text-[11px] font-bold text-neutral-800">
                              Ref: {r.payoutReference}
                            </p>
                          )}
                          <p className="text-[11px]">
                            {new Date(r.creditedAt || r.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
