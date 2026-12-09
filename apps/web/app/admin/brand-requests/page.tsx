"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Globe,
  Mail,
  Phone,
  RefreshCw,
  Search,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { api } from "@/app/api";
import {
  formatDate,
  type AdminBrandBooking,
  type AdminBrandBookingSummary,
  type BrandRequestStatus,
} from "../data";

const defaultSummary: AdminBrandBookingSummary = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
};

export default function AdminBrandRequestsPage() {
  const [bookings, setBookings] = useState<AdminBrandBooking[]>([]);
  const [summary, setSummary] = useState<AdminBrandBookingSummary>(defaultSummary);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | BrandRequestStatus>("ALL");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<AdminBrandBooking | null>(null);
  const [adminNotes, setAdminNotes] = useState("");

  const fetchBookings = async (status = statusFilter, q = search) => {
    setLoading(true);
    setNotice(null);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (status !== "ALL") params.set("status", status);
      if (q.trim()) params.set("search", q.trim());
      const res = await api<{
        bookings: AdminBrandBooking[];
        summary: AdminBrandBookingSummary;
      }>(`/admin/brand-bookings?${params.toString()}`);
      setBookings(res.bookings || []);
      setSummary(res.summary || defaultSummary);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to load brand call bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings(statusFilter, search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchBookings(statusFilter, search);
  };

  const reviewBooking = async (
    id: string,
    status: "APPROVED" | "REJECTED",
    notesOverride?: string
  ) => {
    setActionLoadingId(id);
    try {
      await api(`/admin/brand-bookings/${id}/review`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          adminNotes: notesOverride ?? undefined,
        }),
      });
      setNotice(
        status === "APPROVED"
          ? "Brand work email approved! They can now create an account and sign in."
          : "Brand call booking rejected."
      );
      setSelectedBooking(null);
      setAdminNotes("");
      await fetchBookings(statusFilter, search);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to update booking status");
    } finally {
      setActionLoadingId(null);
    }
  };

  const openDetailModal = (b: AdminBrandBooking) => {
    setSelectedBooking(b);
    setAdminNotes(b.adminNotes || "");
  };

  const statusBadge = (status: BrandRequestStatus) => {
    if (status === "APPROVED") {
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
    }
    if (status === "REJECTED") {
      return "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300";
    }
    return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
  };

  const normalizeWebsiteHref = (url: string) => {
    if (!url) return "#";
    return /^https?:\/\//i.test(url) ? url : `https://${url}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-[-0.05em] text-neutral-900 dark:text-white">
            Brand Call Bookings
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Review brand onboarding calls and approve work emails for account creation.
          </p>
        </div>

        <button
          onClick={() => fetchBookings(statusFilter, search)}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-navy/15 bg-white dark:bg-white/10 dark:border-white/15 px-4 py-2 text-xs font-bold text-neutral-700 dark:text-white shadow-sm transition hover:bg-neutral-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin text-navy" : "text-neutral-500"} />
          Refresh Requests
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0c1829] p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Total Requests</p>
          <p className="mt-1 text-2xl font-black text-neutral-900 dark:text-white">{summary.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200/70 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-950/20 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Pending Review</p>
          <p className="mt-1 text-2xl font-black text-amber-900 dark:text-amber-200">{summary.pending}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Approved</p>
          <p className="mt-1 text-2xl font-black text-emerald-900 dark:text-emerald-200">{summary.approved}</p>
        </div>
        <div className="rounded-2xl border border-red-200/70 dark:border-red-900/40 bg-red-50/60 dark:bg-red-950/20 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-300">Rejected</p>
          <p className="mt-1 text-2xl font-black text-red-900 dark:text-red-200">{summary.rejected}</p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-navy/15 bg-navy-soft/60 dark:bg-white/10 dark:border-white/15 px-4 py-3 text-xs font-semibold text-navy dark:text-sky-300">
          {notice}
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by name, company, work email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#0c1829] pl-10 pr-4 py-2 text-xs font-medium outline-none focus:border-navy"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#0c1829] p-1 text-xs">
          {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-3 py-1 font-bold transition ${
                statusFilter === s
                  ? "bg-navy text-white shadow-sm"
                  : "text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-[#0c1829] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface dark:bg-white/5 text-neutral-500 dark:text-neutral-400 font-bold uppercase tracking-wider border-b border-navy/10 dark:border-white/10">
              <tr>
                <th className="p-4">Contact Person</th>
                <th className="p-4">Company &amp; Niche</th>
                <th className="p-4">Campaign Fit</th>
                <th className="p-4">Approval Status</th>
                <th className="p-4">Submitted</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-400">
                    <RefreshCw size={20} className="mx-auto animate-spin mb-2 text-navy" />
                    Loading call booking requests...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-400">
                    No call booking requests found for the selected filter.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-neutral-50/60 dark:hover:bg-white/5 transition">
                    <td className="p-4">
                      <div className="space-y-0.5">
                        <p className="font-bold text-neutral-900 dark:text-white">
                          {b.firstName} {b.lastName}
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{b.contactType}</p>
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy dark:text-sky-300">
                          <Mail size={11} /> {b.workEmail}
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          {b.phoneCountryCode} {b.phoneNumber}
                        </p>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="space-y-1">
                        <p className="font-bold text-neutral-900 dark:text-white">{b.companyName || `${b.firstName} ${b.lastName}`}</p>
                        {b.companyWebsite ? (
                          <a
                            href={normalizeWebsiteHref(b.companyWebsite)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {b.companyWebsite} <ExternalLink size={10} />
                          </a>
                        ) : (
                          <p className="text-[11px] text-neutral-400">—</p>
                        )}
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{b.businessCategory || b.contactType}</p>
                      </div>
                    </td>

                    <td className="p-4">
                      {b.monthlyBudget || b.targetPlatforms || b.launchTimeline ? (
                        <div className="space-y-0.5 text-[11px]">
                          {b.monthlyBudget && <p className="font-bold text-neutral-800 dark:text-neutral-200">{b.monthlyBudget}</p>}
                          {b.targetPlatforms && <p className="text-neutral-500 dark:text-neutral-400">{b.targetPlatforms}</p>}
                          {b.launchTimeline && <p className="text-neutral-400">{b.launchTimeline}</p>}
                        </div>
                      ) : (
                        <span className="text-[11px] text-neutral-400">Contact-only request</span>
                      )}
                    </td>

                    <td className="p-4">
                      <div className="space-y-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusBadge(
                            b.status
                          )}`}
                        >
                          {b.status === "APPROVED" ? (
                            <CheckCircle2 size={11} />
                          ) : b.status === "REJECTED" ? (
                            <XCircle size={11} />
                          ) : (
                            <Clock size={11} />
                          )}
                          {b.status}
                        </span>
                        {b.accountCreated && (
                          <p className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 block">
                            <UserCheck size={11} /> Account Created (@{b.registeredUser?.username})
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="p-4 text-neutral-500 dark:text-neutral-400 font-medium whitespace-nowrap">
                      {formatDate(b.createdAt)}
                    </td>

                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openDetailModal(b)}
                          className="inline-flex items-center gap-1 rounded-full border border-black/10 dark:border-white/15 px-3 py-1 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10"
                        >
                          <Eye size={12} /> View
                        </button>
                        {b.status !== "APPROVED" && (
                          <button
                            onClick={() => reviewBooking(b.id, "APPROVED")}
                            disabled={actionLoadingId === b.id}
                            className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {actionLoadingId === b.id ? "..." : "Approve"}
                          </button>
                        )}
                        {b.status !== "REJECTED" && (
                          <button
                            onClick={() => reviewBooking(b.id, "REJECTED")}
                            disabled={actionLoadingId === b.id}
                            className="rounded-full border border-red-200 dark:border-red-900/60 px-3 py-1 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail & Review Modal */}
      {selectedBooking && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBooking(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#0c1829] p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 dark:border-white/10 pb-4">
              <div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusBadge(selectedBooking.status)}`}>
                  {selectedBooking.status}
                </span>
                <h2 className="mt-2 text-xl font-black text-neutral-900 dark:text-white">
                  {selectedBooking.companyName}
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Submitted {formatDate(selectedBooking.createdAt)}
                </p>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="rounded-full bg-neutral-100 dark:bg-white/10 p-2 text-neutral-600 dark:text-white hover:bg-neutral-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className={`grid gap-4 text-xs ${selectedBooking.companyWebsite || selectedBooking.monthlyBudget || selectedBooking.targetPlatforms ? "sm:grid-cols-2" : ""}`}>
              <div className="rounded-2xl bg-neutral-50 dark:bg-white/5 p-4 space-y-2">
                <p className="font-black uppercase tracking-wider text-neutral-400 text-[10px]">Contact Details</p>
                <p><span className="text-neutral-500">Name:</span> <strong className="text-neutral-900 dark:text-white">{selectedBooking.firstName} {selectedBooking.lastName}</strong></p>
                <p><span className="text-neutral-500">Type:</span> <strong className="text-neutral-900 dark:text-white">{selectedBooking.contactType}</strong></p>
                <p className="flex items-center gap-1.5">
                  <Mail size={12} className="text-navy dark:text-sky-300" />
                  <strong className="text-navy dark:text-sky-300">{selectedBooking.workEmail}</strong>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone size={12} className="text-neutral-400" />
                  <strong>{selectedBooking.phoneCountryCode} {selectedBooking.phoneNumber}</strong>
                </p>
              </div>

              {(selectedBooking.companyWebsite || selectedBooking.monthlyBudget || selectedBooking.targetPlatforms) && (
                <div className="rounded-2xl bg-neutral-50 dark:bg-white/5 p-4 space-y-2">
                  <p className="font-black uppercase tracking-wider text-neutral-400 text-[10px]">Business &amp; Campaign</p>
                  {selectedBooking.companyName && (
                    <p className="flex items-center gap-1.5">
                      <Building2 size={12} className="text-neutral-400" />
                      <strong>{selectedBooking.companyName}</strong>
                    </p>
                  )}
                  {selectedBooking.companyWebsite && (
                    <p className="flex items-center gap-1.5">
                      <Globe size={12} className="text-neutral-400" />
                      <a
                        href={normalizeWebsiteHref(selectedBooking.companyWebsite)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                      >
                        {selectedBooking.companyWebsite}
                      </a>
                    </p>
                  )}
                  {selectedBooking.businessCategory && <p><span className="text-neutral-500">Category:</span> <strong>{selectedBooking.businessCategory}</strong></p>}
                  {selectedBooking.targetPlatforms && <p><span className="text-neutral-500">Platforms:</span> <strong>{selectedBooking.targetPlatforms}</strong></p>}
                  {selectedBooking.monthlyBudget && <p><span className="text-neutral-500">Budget:</span> <strong>{selectedBooking.monthlyBudget}</strong></p>}
                  {selectedBooking.hasExistingContent && <p><span className="text-neutral-500">Source Videos:</span> <strong>{selectedBooking.hasExistingContent}</strong></p>}
                  {selectedBooking.launchTimeline && <p><span className="text-neutral-500">Launch:</span> <strong>{selectedBooking.launchTimeline}</strong></p>}
                </div>
              )}
            </div>

            {selectedBooking.notes && (
              <div className="rounded-2xl border border-black/5 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 text-xs">
                <p className="font-black uppercase tracking-wider text-neutral-400 text-[10px] mb-1">Lead Notes / Preferred Slot</p>
                <p className="text-neutral-700 dark:text-neutral-200">{selectedBooking.notes}</p>
              </div>
            )}

            <div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  Admin Review Notes (optional)
                </span>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Internal notes about call outcome or approval decision..."
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3.5 py-2 text-xs outline-none focus:border-navy"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-neutral-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-full border border-neutral-200 dark:border-white/15 px-4 py-2 text-xs font-bold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => reviewBooking(selectedBooking.id, "REJECTED", adminNotes)}
                disabled={actionLoadingId === selectedBooking.id}
                className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50"
              >
                Reject Request
              </button>
              <button
                type="button"
                onClick={() => reviewBooking(selectedBooking.id, "APPROVED", adminNotes)}
                disabled={actionLoadingId === selectedBooking.id}
                className="rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                Approve Work Email
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
