"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { Footer, PublicNav } from "../components";
import { api, authApi, setAuthData, UserSession } from "../api";

type PageMode = "book" | "create" | "login";

interface BookingFormState {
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
  notes: string;
}

const initialBookingForm: BookingFormState = {
  contactType: "A brand / business",
  firstName: "",
  lastName: "",
  workEmail: "",
  phoneCountryCode: "+91",
  phoneNumber: "",
  companyName: "",
  companyWebsite: "",
  businessCategory: "E-commerce / D2C",
  targetPlatforms: "Instagram Reels & YouTube Shorts",
  monthlyBudget: "₹25,000 – ₹1,00,000",
  hasExistingContent: "Yes — Podcasts / YouTube videos ready",
  launchTimeline: "Immediately (This week)",
  notes: "",
};

const countryCodes = [
  { code: "+91", label: "🇮🇳 +91" },
  { code: "+1", label: "🇺🇸 +1" },
  { code: "+44", label: "🇬🇧 +44" },
  { code: "+971", label: "🇦🇪 +971" },
  { code: "+65", label: "🇸🇬 +65" },
];

export default function BookACallPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f8f9fb] dark:bg-[#070b14]" aria-busy="true" />}>
      <BookACallContent />
    </Suspense>
  );
}

function BookACallContent() {
  const searchParams = useSearchParams();
  const initialModeParam = searchParams.get("mode");
  const [pageMode, setPageMode] = useState<PageMode>(
    initialModeParam === "create" ? "create" : initialModeParam === "login" ? "login" : "book"
  );

  // 2-Tab Book a Call state
  const [step, setStep] = useState<1 | 2>(1);
  const [bookingForm, setBookingForm] = useState<BookingFormState>(initialBookingForm);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [submittedBooking, setSubmittedBooking] = useState<{ workEmail: string; companyName: string } | null>(null);

  // Create Account & Sign In state (for admin-approved work emails)
  const [createForm, setCreateForm] = useState({
    email: "",
    name: "",
    username: "",
    password: "",
  });
  const [emailStatus, setEmailStatus] = useState<{
    checkedEmail: string;
    status: "PENDING" | "APPROVED" | "REJECTED" | "NOT_FOUND";
    alreadyRegistered: boolean;
    companyName?: string;
  } | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);

  const [loginForm, setLoginForm] = useState({
    identifier: "",
    password: "",
  });

  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState("");

  useEffect(() => {
    if (initialModeParam === "create") setPageMode("create");
    else if (initialModeParam === "login") setPageMode("login");
  }, [initialModeParam]);

  const updateBooking = (field: keyof BookingFormState, value: string) => {
    setBookingForm((prev) => ({ ...prev, [field]: value }));
    if (bookingError) setBookingError("");
  };

  const validateTab1 = (): boolean => {
    if (!bookingForm.firstName.trim() || !bookingForm.lastName.trim()) {
      setBookingError("Please enter your first and last name.");
      return false;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(bookingForm.workEmail.trim())) {
      setBookingError("Please enter a valid work email address.");
      return false;
    }
    if (bookingForm.phoneNumber.trim().length < 6) {
      setBookingError("Please enter a valid phone number.");
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    setBookingError("");
    if (validateTab1()) {
      setStep(2);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError("");
    if (!validateTab1()) {
      setStep(1);
      return;
    }
    if (!bookingForm.companyName.trim() || !bookingForm.companyWebsite.trim()) {
      setBookingError("Please enter your company name and website or channel link.");
      return;
    }

    setBookingLoading(true);
    try {
      await api("/brand-bookings", {
        method: "POST",
        body: JSON.stringify(bookingForm),
      });
      setSubmittedBooking({
        workEmail: bookingForm.workEmail.trim().toLowerCase(),
        companyName: bookingForm.companyName.trim(),
      });
      setCreateForm((prev) => ({
        ...prev,
        email: bookingForm.workEmail.trim().toLowerCase(),
        name: bookingForm.companyName.trim(),
      }));
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Failed to submit call booking request.");
    } finally {
      setBookingLoading(false);
    }
  };

  const verifyWorkEmailStatus = async (rawEmail: string) => {
    const trimmed = rawEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setEmailStatus(null);
      return;
    }
    setCheckingEmail(true);
    try {
      const res = await api<{
        status: "PENDING" | "APPROVED" | "REJECTED" | "NOT_FOUND";
        alreadyRegistered: boolean;
        companyName?: string;
      }>(`/brand-bookings/status?email=${encodeURIComponent(trimmed)}`);
      setEmailStatus({ checkedEmail: trimmed, ...res });
      if (res.companyName && !createForm.name) {
        setCreateForm((prev) => ({ ...prev, name: res.companyName || "" }));
      }
    } catch {
      setEmailStatus(null);
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice("");
    const email = createForm.email.trim().toLowerCase();
    const username = createForm.username.trim();
    const name = createForm.name.trim() || username;
    if (!email || !username || !createForm.password) {
      setAuthNotice("Please fill in your approved work email, username, and password.");
      return;
    }
    setAuthLoading(true);
    try {
      const fakeSupabaseId = "sb_" + Math.random().toString(36).substring(2, 11);
      const user = await authApi<UserSession>("/auth/register", {
        supabaseId: fakeSupabaseId,
        email,
        name,
        username,
        password: createForm.password,
        role: "CREATOR",
      });
      const token = "creatorflow_token_" + user.id;
      setAuthData(token, user);
      window.location.href = "/creator";
    } catch (err) {
      setAuthNotice(err instanceof Error ? err.message : "Could not create Brand account.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice("");
    if (!loginForm.identifier.trim() || !loginForm.password) {
      setAuthNotice("Please enter your approved work email (or username) and password.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await authApi<{ token: string; user: UserSession }>("/auth/login", {
        username: loginForm.identifier.trim(),
        password: loginForm.password,
      });
      if (res.user.role !== "CREATOR") {
        setAuthNotice(`This is a ${res.user.role} account. Please use the ${res.user.role.toLowerCase()} sign-in section.`);
        setAuthLoading(false);
        return;
      }
      setAuthData(res.token, res.user);
      window.location.href = "/creator";
    } catch (err) {
      setAuthNotice(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fb] dark:bg-[#070b14] text-neutral-900 dark:text-neutral-100">
      <PublicNav />

      <main className="flex-1 relative overflow-hidden py-10 md:py-16">
        {/* Ambient background glow */}
        <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-950/30" />
        <div className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-indigo-100/50 blur-3xl dark:bg-indigo-950/25" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            {/* ─── LEFT COLUMN: BRAND VALUE PROP (INSPIRED BY REFERENCE) ─── */}
            <div className="lg:col-span-5 space-y-7 pt-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white/90 dark:bg-white/5 dark:border-white/10 px-3.5 py-1.5 text-xs font-bold text-navy dark:text-sky-300 shadow-xs">
                <CalendarCheck size={14} />
                <span>ONBOARDING · INTRO CALL</span>
              </div>

              <div>
                <h1 className="text-4xl sm:text-5xl font-black tracking-[-0.04em] leading-[1.06] text-neutral-950 dark:text-white">
                  Book a Free Intro Call
                </h1>
                <p className="mt-4 text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
                  Tell us about your brand and what you want to promote. After a quick call, we&apos;ll approve your work email so you can start campaigns on Reviral and pay only for verified views.
                </p>
              </div>

              {/* Project-specific onboarding flow guide */}
              <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white/80 dark:bg-white/5 p-5 space-y-4 shadow-xs">
                <p className="text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  How brand access works
                </p>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0a1128] text-xs font-bold text-white dark:bg-white dark:text-black">1</span>
                    <div>
                      <p className="font-bold text-neutral-900 dark:text-white">Book your intro call</p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">Share your contact and a few campaign details in 2 quick steps.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-soft text-xs font-bold text-navy dark:bg-white/10 dark:text-sky-300">2</span>
                    <div>
                      <p className="font-bold text-neutral-900 dark:text-white">Get approved</p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">After our call, we approve your work email.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-soft text-xs font-bold text-navy dark:bg-white/10 dark:text-sky-300">3</span>
                    <div>
                      <p className="font-bold text-neutral-900 dark:text-white">Create your account and launch campaigns</p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">Use your approved work email to register and sign in anytime.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Trust Highlights */}
              <div className="grid grid-cols-2 gap-3 text-xs font-bold text-neutral-700 dark:text-neutral-300">
                <div className="flex items-center gap-2 rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3.5 py-3">
                  <CheckCircle2 size={15} className="text-teal-600 shrink-0" />
                  <span>100% Verified Views</span>
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3.5 py-3">
                  <Video size={15} className="text-blue-600 shrink-0" />
                  <span>Reels &amp; Shorts</span>
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3.5 py-3">
                  <Users size={15} className="text-indigo-600 shrink-0" />
                  <span>Vetted Clip Editors</span>
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3.5 py-3">
                  <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
                  <span>Pay Only for Real Views</span>
                </div>
              </div>
            </div>

            {/* ─── RIGHT COLUMN: FORM CARD ─── */}
            <div className="lg:col-span-7">
              <div className="rounded-[28px] border border-black/10 dark:border-white/10 bg-white dark:bg-[#0c1829] p-6 sm:p-8 shadow-2xl">
                {/* Top Switcher Bar */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 dark:border-white/10 pb-4">
                  <div className="flex rounded-full bg-neutral-100 dark:bg-white/10 p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => { setPageMode("book"); setAuthNotice(""); }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                        pageMode === "book"
                          ? "bg-[#0a1128] text-white shadow dark:bg-white dark:text-black"
                          : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-900"
                      }`}
                    >
                      <CalendarCheck size={13} />
                      Book a Call
                    </button>
                    <button
                      type="button"
                      onClick={() => { setPageMode("create"); setAuthNotice(""); }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                        pageMode === "create"
                          ? "bg-[#0a1128] text-white shadow dark:bg-white dark:text-black"
                          : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-900"
                      }`}
                    >
                      <UserPlus size={13} />
                      Create Account
                    </button>
                    <button
                      type="button"
                      onClick={() => { setPageMode("login"); setAuthNotice(""); }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                        pageMode === "login"
                          ? "bg-[#0a1128] text-white shadow dark:bg-white dark:text-black"
                          : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-900"
                      }`}
                    >
                      <LogIn size={13} />
                      Sign In
                    </button>
                  </div>
                  <span className="text-[11px] font-semibold text-neutral-400">
                    {pageMode === "book" ? "2 quick steps" : "Approved work email required"}
                  </span>
                </div>

                {/* ════════════ MODE 1: BOOK A CALL (2 TABS ONLY) ════════════ */}
                {pageMode === "book" && (
                  submittedBooking ? (
                    <div className="py-6 text-center space-y-5">
                      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <CheckCircle2 size={28} />
                      </div>
                      <div>
                        <h2 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
                          Call Booking Submitted!
                        </h2>
                        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 max-w-md mx-auto">
                          Thank you! We received the onboarding request for{" "}
                          <span className="font-bold text-neutral-900 dark:text-white">{submittedBooking.companyName}</span>.
                        </p>
                      </div>

                      <div className="rounded-2xl border border-navy/15 bg-navy-soft/40 dark:bg-white/5 dark:border-white/10 p-4 text-left text-xs space-y-2">
                        <p className="font-bold text-neutral-800 dark:text-neutral-200">
                          Work Email Registered for Approval:
                        </p>
                        <p className="font-mono text-sm font-bold text-navy dark:text-sky-300">
                          {submittedBooking.workEmail}
                        </p>
                        <p className="text-neutral-500 dark:text-neutral-400">
                          Once our admin team reviews and approves your request, come back here and use{" "}
                          <span className="font-semibold text-neutral-800 dark:text-white">Create Account</span> with this exact work email.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setPageMode("create")}
                          className="inline-flex items-center gap-2 rounded-full bg-[#0a1128] px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-[#131f42] dark:bg-white dark:text-black"
                        >
                          <UserPlus size={14} />
                          Go to Create Account
                        </button>
                        <Link
                          href="/"
                          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 dark:border-white/15 px-5 py-2.5 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/5"
                        >
                          Back to Home
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* 2-Tab Stepper Header */}
                      <div className="mb-6 flex items-center gap-3 text-sm font-bold">
                        <button
                          type="button"
                          onClick={() => { setStep(1); setBookingError(""); }}
                          className={`inline-flex items-center gap-2 transition ${
                            step === 1 ? "text-neutral-950 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400"
                          }`}
                        >
                          <span
                            className={`grid h-6 w-6 place-items-center rounded-full text-xs font-black ${
                              step === 1
                                ? "bg-[#0a1128] text-white dark:bg-white dark:text-black"
                                : "border border-neutral-300 dark:border-white/20 text-neutral-600 dark:text-neutral-300"
                            }`}
                          >
                            1
                          </span>
                          <span>Contact</span>
                        </button>

                        <ChevronRight size={15} className="text-neutral-400" />

                        <button
                          type="button"
                          onClick={handleNextStep}
                          className={`inline-flex items-center gap-2 transition ${
                            step === 2 ? "text-neutral-950 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400"
                          }`}
                        >
                          <span
                            className={`grid h-6 w-6 place-items-center rounded-full text-xs font-black ${
                              step === 2
                                ? "bg-[#0a1128] text-white dark:bg-white dark:text-black"
                                : "border border-neutral-300 dark:border-white/20 text-neutral-600 dark:text-neutral-300"
                            }`}
                          >
                            2
                          </span>
                          <span>Business &amp; Campaign</span>
                        </button>
                      </div>

                      {bookingError && (
                        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400">
                          {bookingError}
                        </div>
                      )}

                      <form onSubmit={handleBookingSubmit} className="space-y-4">
                        {step === 1 ? (
                          <>
                            <label className="block">
                              <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                Which best describes you? <span className="text-red-500">*</span>
                              </span>
                              <select
                                value={bookingForm.contactType}
                                onChange={(e) => updateBooking("contactType", e.target.value)}
                                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-navy"
                              >
                                <option value="A brand / business">A brand / business</option>
                                <option value="Podcast / Long-form creator">Podcast / Long-form creator</option>
                                <option value="E-commerce / D2C brand">E-commerce / D2C brand</option>
                                <option value="Media / Talent agency">Media / Talent agency</option>
                              </select>
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  First name <span className="text-red-500">*</span>
                                </span>
                                <input
                                  required
                                  type="text"
                                  value={bookingForm.firstName}
                                  onChange={(e) => updateBooking("firstName", e.target.value)}
                                  placeholder="Aarav"
                                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                                />
                              </label>
                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  Last name <span className="text-red-500">*</span>
                                </span>
                                <input
                                  required
                                  type="text"
                                  value={bookingForm.lastName}
                                  onChange={(e) => updateBooking("lastName", e.target.value)}
                                  placeholder="Sharma"
                                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                                />
                              </label>
                            </div>

                            <label className="block">
                              <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                Work email <span className="text-red-500">*</span>
                              </span>
                              <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5">
                                <Mail size={15} className="text-neutral-400 shrink-0" />
                                <input
                                  required
                                  type="email"
                                  value={bookingForm.workEmail}
                                  onChange={(e) => updateBooking("workEmail", e.target.value)}
                                  placeholder="you@company.com"
                                  className="w-full bg-transparent text-sm outline-none"
                                />
                              </div>
                              <span className="mt-1 block text-[11px] text-neutral-400">
                                After admin approval, this work email unlocks Create Account &amp; Sign In.
                              </span>
                            </label>

                            <label className="block">
                              <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                Phone number <span className="text-red-500">*</span>
                              </span>
                              <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3 py-1.5">
                                <select
                                  aria-label="Country code"
                                  value={bookingForm.phoneCountryCode}
                                  onChange={(e) => updateBooking("phoneCountryCode", e.target.value)}
                                  className="bg-transparent text-sm font-semibold outline-none pr-1"
                                >
                                  {countryCodes.map((c) => (
                                    <option key={c.code} value={c.code}>
                                      {c.label}
                                    </option>
                                  ))}
                                </select>
                                <span className="h-5 w-px bg-neutral-300 dark:bg-white/15" />
                                <Phone size={14} className="text-neutral-400 shrink-0" />
                                <input
                                  required
                                  type="tel"
                                  value={bookingForm.phoneNumber}
                                  onChange={(e) => updateBooking("phoneNumber", e.target.value)}
                                  placeholder="98765 43210"
                                  className="w-full bg-transparent py-1 text-sm outline-none"
                                />
                              </div>
                            </label>

                            <div className="flex justify-end pt-3">
                              <button
                                type="button"
                                onClick={handleNextStep}
                                className="inline-flex items-center gap-2 rounded-full bg-[#0a1128] px-7 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#131f42] dark:bg-white dark:text-black"
                              >
                                <span>Next</span>
                                <ArrowRight size={15} />
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  Company name <span className="text-red-500">*</span>
                                </span>
                                <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5">
                                  <Building2 size={15} className="text-neutral-400 shrink-0" />
                                  <input
                                    required
                                    type="text"
                                    value={bookingForm.companyName}
                                    onChange={(e) => updateBooking("companyName", e.target.value)}
                                    placeholder="Acme Studio"
                                    className="w-full bg-transparent text-sm outline-none"
                                  />
                                </div>
                              </label>
                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  Company website / Channel <span className="text-red-500">*</span>
                                </span>
                                <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5">
                                  <Globe size={15} className="text-neutral-400 shrink-0" />
                                  <input
                                    required
                                    type="text"
                                    value={bookingForm.companyWebsite}
                                    onChange={(e) => updateBooking("companyWebsite", e.target.value)}
                                    placeholder="https://yourbrand.com"
                                    className="w-full bg-transparent text-sm outline-none"
                                  />
                                </div>
                              </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  Business category <span className="text-red-500">*</span>
                                </span>
                                <select
                                  value={bookingForm.businessCategory}
                                  onChange={(e) => updateBooking("businessCategory", e.target.value)}
                                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-navy"
                                >
                                  <option value="E-commerce / D2C">E-commerce / D2C</option>
                                  <option value="Tech & SaaS">Tech &amp; SaaS</option>
                                  <option value="Podcast & Media">Podcast &amp; Media</option>
                                  <option value="Fashion & Lifestyle">Fashion &amp; Lifestyle</option>
                                  <option value="Fitness & Wellness">Fitness &amp; Wellness</option>
                                  <option value="Gaming & Esports">Gaming &amp; Esports</option>
                                  <option value="Finance & Education">Finance &amp; Education</option>
                                  <option value="Other">Other</option>
                                </select>
                              </label>

                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  Target clip platforms <span className="text-red-500">*</span>
                                </span>
                                <select
                                  value={bookingForm.targetPlatforms}
                                  onChange={(e) => updateBooking("targetPlatforms", e.target.value)}
                                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-navy"
                                >
                                  <option value="Instagram Reels & YouTube Shorts">Instagram Reels &amp; YouTube Shorts</option>
                                  <option value="Instagram Reels">Instagram Reels only</option>
                                  <option value="YouTube Shorts">YouTube Shorts only</option>
                                </select>
                              </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  Monthly campaign budget <span className="text-red-500">*</span>
                                </span>
                                <select
                                  value={bookingForm.monthlyBudget}
                                  onChange={(e) => updateBooking("monthlyBudget", e.target.value)}
                                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-navy"
                                >
                                  <option value="Under ₹25,000">Under ₹25,000</option>
                                  <option value="₹25,000 – ₹1,00,000">₹25,000 – ₹1,00,000</option>
                                  <option value="₹1,00,000 – ₹5,00,000">₹1,00,000 – ₹5,00,000</option>
                                  <option value="₹5,00,000+">₹5,00,000+</option>
                                </select>
                              </label>

                              <label className="block">
                                <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                  How soon do you want to launch? <span className="text-red-500">*</span>
                                </span>
                                <select
                                  value={bookingForm.launchTimeline}
                                  onChange={(e) => updateBooking("launchTimeline", e.target.value)}
                                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-navy"
                                >
                                  <option value="Immediately (This week)">Immediately (This week)</option>
                                  <option value="Within 2–4 weeks">Within 2–4 weeks</option>
                                  <option value="Next month / Exploring">Next month / Exploring</option>
                                </select>
                              </label>
                            </div>

                            <label className="block">
                              <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                Do you already have long-form source videos? <span className="text-red-500">*</span>
                              </span>
                              <select
                                value={bookingForm.hasExistingContent}
                                onChange={(e) => updateBooking("hasExistingContent", e.target.value)}
                                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-navy"
                              >
                                <option value="Yes — Podcasts / YouTube videos ready">Yes — Podcasts / YouTube videos ready</option>
                                <option value="Yes — Product / Event footage ready">Yes — Product / Event footage ready</option>
                                <option value="Not yet — Planning upcoming shoots">Not yet — Planning upcoming shoots</option>
                              </select>
                            </label>

                            <label className="block">
                              <span className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                                Campaign goals or preferred call slot (optional)
                              </span>
                              <textarea
                                rows={2}
                                value={bookingForm.notes}
                                onChange={(e) => updateBooking("notes", e.target.value)}
                                placeholder="e.g. Looking for 20 Instagram Reels/month from our weekly founder podcast. Preferred call time: 4 PM IST."
                                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2 text-sm outline-none focus:border-navy"
                              />
                            </label>

                            <div className="flex items-center justify-between pt-3">
                              <button
                                type="button"
                                onClick={() => { setStep(1); setBookingError(""); }}
                                className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-white/10 px-5 py-2.5 text-sm font-bold text-neutral-700 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/20 transition"
                              >
                                <ArrowLeft size={15} />
                                <span>Back</span>
                              </button>

                              <button
                                type="submit"
                                disabled={bookingLoading}
                                className="inline-flex items-center gap-2 rounded-full bg-[#0a1128] px-7 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#131f42] disabled:opacity-60 dark:bg-white dark:text-black"
                              >
                                <span>{bookingLoading ? "Submitting..." : "Book a Call"}</span>
                                <Sparkles size={15} />
                              </button>
                            </div>
                          </>
                        )}
                      </form>
                    </>
                  )
                )}

                {/* ════════════ MODE 2: CREATE ACCOUNT (APPROVED WORK EMAIL) ════════════ */}
                {pageMode === "create" && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-neutral-900 dark:text-white">
                        Create Brand Account
                      </h2>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        Use the work email approved by our admin team after your call booking.
                      </p>
                    </div>

                    {authNotice && (
                      <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400">
                        {authNotice}
                      </div>
                    )}

                    <form onSubmit={handleCreateAccount} className="space-y-4">
                      <div>
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">
                            Approved Work Email *
                          </span>
                          <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5">
                            <Mail size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                            <input
                              required
                              type="email"
                              value={createForm.email}
                              onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
                              onBlur={() => verifyWorkEmailStatus(createForm.email)}
                              placeholder="you@company.com"
                              className="w-full bg-transparent text-sm outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => verifyWorkEmailStatus(createForm.email)}
                              className="shrink-0 rounded-lg bg-white dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold text-navy dark:text-sky-300 border border-black/10 dark:border-white/10 hover:bg-neutral-50"
                            >
                              {checkingEmail ? "Checking..." : "Check"}
                            </button>
                          </div>
                        </label>

                        {emailStatus && (
                          <div className="mt-2 text-xs font-semibold">
                            {emailStatus.alreadyRegistered ? (
                              <span className="text-amber-600 dark:text-amber-400">
                                Account already created for this email.{" "}
                                <button type="button" onClick={() => setPageMode("login")} className="underline font-bold">
                                  Sign in instead →
                                </button>
                              </span>
                            ) : emailStatus.status === "APPROVED" ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 size={13} /> Approved! You can create your Brand account below.
                              </span>
                            ) : emailStatus.status === "PENDING" ? (
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                <Clock size={13} /> Pending admin approval. Once approved, you can register here.
                              </span>
                            ) : (
                              <span className="text-red-600 dark:text-red-400">
                                Not approved yet.{" "}
                                <button type="button" onClick={() => setPageMode("book")} className="underline font-bold">
                                  Book a call first →
                                </button>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">
                            Brand / Display Name *
                          </span>
                          <input
                            required
                            type="text"
                            value={createForm.name}
                            onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
                            placeholder="Acme Studio"
                            className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">
                            Username *
                          </span>
                          <input
                            required
                            type="text"
                            value={createForm.username}
                            onChange={(e) => setCreateForm((prev) => ({ ...prev, username: e.target.value }))}
                            placeholder="acmestudio"
                            className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                          />
                        </label>
                      </div>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">
                          Password *
                        </span>
                        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5">
                          <ShieldCheck size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                          <input
                            required
                            type="password"
                            minLength={6}
                            value={createForm.password}
                            onChange={(e) => setCreateForm((prev) => ({ ...prev, password: e.target.value }))}
                            placeholder="At least 6 characters"
                            className="w-full bg-transparent text-sm outline-none"
                          />
                        </div>
                      </label>

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full rounded-full bg-[#0a1128] py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#131f42] disabled:opacity-60 dark:bg-white dark:text-black"
                      >
                        {authLoading ? "Creating account..." : "Create Brand Account"}
                      </button>
                    </form>
                  </div>
                )}

                {/* ════════════ MODE 3: SIGN IN (APPROVED BRANDS) ════════════ */}
                {pageMode === "login" && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-neutral-900 dark:text-white">
                        Brand Sign In
                      </h2>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        Sign in using your approved work email or username.
                      </p>
                    </div>

                    {authNotice && (
                      <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400">
                        {authNotice}
                      </div>
                    )}

                    <form onSubmit={handleSignIn} className="space-y-4">
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">
                          Approved Work Email or Username *
                        </span>
                        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5">
                          <Mail size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                          <input
                            required
                            type="text"
                            value={loginForm.identifier}
                            onChange={(e) => setLoginForm((prev) => ({ ...prev, identifier: e.target.value }))}
                            placeholder="you@company.com"
                            className="w-full bg-transparent text-sm outline-none"
                          />
                        </div>
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">
                          Password *
                        </span>
                        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5 px-3.5 py-2.5">
                          <ShieldCheck size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                          <input
                            required
                            type="password"
                            value={loginForm.password}
                            onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                            placeholder="••••••••"
                            className="w-full bg-transparent text-sm outline-none"
                          />
                        </div>
                      </label>

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full rounded-full bg-[#0a1128] py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#131f42] disabled:opacity-60 dark:bg-white dark:text-black"
                      >
                        {authLoading ? "Signing in..." : "Sign in to Brand Workspace"}
                      </button>

                      <div className="pt-1 text-center text-xs text-neutral-500 dark:text-neutral-400">
                        Haven&apos;t booked an onboarding call yet?{" "}
                        <button
                          type="button"
                          onClick={() => { setPageMode("book"); setAuthNotice(""); }}
                          className="font-bold text-navy dark:text-sky-300 hover:underline"
                        >
                          Book a Call →
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
