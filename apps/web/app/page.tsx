"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CircleDot,
  CircleUserRound,
  Mail,
  ShieldCheck,
  X,
  Eye,
  IndianRupee,
  Scissors,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  ChevronDown,
  Play,
  Phone,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Footer, PublicNav, CampaignCard, CampaignCardData } from "./components";
import { authApi, api, UserSession, setAuthData } from "./api";
import { HeroSectionExact } from "./landing-components/HeroSectionExact";
import { WorkflowStepCards } from "./landing-components/WorkflowStepCards";
import { OpenCampaignsBanner } from "./landing-components/OpenCampaignsBanner";
import { SplitAudienceCards } from "./landing-components/SplitAudienceCards";
import { FaqSectionExact } from "./landing-components/FaqSectionExact";
import { NeuralBackground } from "./landing-components/NeuralBackground";

/* ─── Fallback campaign data ─────────────────────────────── */
const fallbackCampaigns: CampaignCardData[] = [
  {
    id: "c-1",
    title: "Summer Viral Reels Challenge",
    description: "Produce dynamic 9:16 vertical edits featuring fast-paced hooks and aesthetic typography.",
    thumbnail: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
    category: "Fashion",
    campaignType: "UGC",
    socialPlatform: "Instagram",
    campaignFund: 100000,
    rewardAmount: 100000,
    editorSlots: 10,
    maximumEditorEarning: 8500,
    earningPer1000Views: 850,
    minimumViews: 10000,
    approvedEditorsCount: 7,
    remainingSlots: 3,
    deadline: "2026-11-05T00:00:00.000Z",
    creator: { name: "Aria Studio", username: "ariastudio" },
  },
  {
    id: "c-2",
    title: "Next-Gen Tech Gadget Unboxing Short",
    description: "Snappy high-retention product unboxings highlighting specs and punchy transitions.",
    thumbnail: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=60",
    category: "Tech",
    campaignType: "CLIPPING",
    socialPlatform: "YouTube",
    campaignFund: 250000,
    rewardAmount: 250000,
    editorSlots: 5,
    maximumEditorEarning: 42500,
    earningPer1000Views: 1500,
    minimumViews: 25000,
    approvedEditorsCount: 2,
    remainingSlots: 3,
    deadline: "2026-11-08T00:00:00.000Z",
    creator: { name: "Neon Byte", username: "neonbyte" },
  },
  {
    id: "c-3",
    title: "High-Intensity Fitness Transformation Reel",
    description: "Sync motivational voiceovers with workout montage clips and bass-heavy audio.",
    thumbnail: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&auto=format&fit=crop&q=60",
    category: "Fitness",
    campaignType: "UGC",
    socialPlatform: "Instagram",
    campaignFund: 150000,
    rewardAmount: 150000,
    editorSlots: 8,
    maximumEditorEarning: 15937,
    earningPer1000Views: 1200,
    minimumViews: 12000,
    approvedEditorsCount: 4,
    remainingSlots: 4,
    deadline: "2026-11-04T00:00:00.000Z",
    creator: { name: "FitPulse Media", username: "fitpulse" },
  },
  {
    id: "c-4",
    title: "Epic Gaming Highlights & Montage Series",
    description: "Transform raw stream VODs into viral YouTube Shorts with kinetic zoom-ins.",
    thumbnail: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=60",
    category: "Gaming",
    campaignType: "CLIPPING",
    socialPlatform: "YouTube",
    campaignFund: 180000,
    rewardAmount: 180000,
    editorSlots: 6,
    maximumEditorEarning: 25500,
    earningPer1000Views: 1000,
    minimumViews: 20000,
    approvedEditorsCount: 1,
    remainingSlots: 5,
    deadline: "2026-11-06T00:00:00.000Z",
    creator: { name: "Apex Pulse", username: "apexpulse" },
  },
];

/* ─── FAQ data ───────────────────────────────────────────── */
const faqs = [
  {
    q: "1. What is Reviral?",
    a: "Reviral is a performance-based content marketplace. Podcasters, film and music producers share official videos for editors to clip, and brands brief creators and influencers to make reels about their products. Everyone is paid for real, verified views.",
  },
  {
    q: "2. Who can join Reviral, and is it free?",
    a: "Brands and content owners book an intro call to get access. Editors and creators can join for free. Nothing is deducted from what editors or creators earn.",
  },
  {
    q: "3. What is the difference between a clipping and a creator campaign?",
    a: "In a clipping campaign, you download the owner's long video and cut short clips from it. In a creator campaign, you shoot your own reel about a brand's product or service, in your own style. Each campaign card shows which type it is.",
  },
  {
    q: "4. How does Reviral charge brands?",
    a: "Brands set a campaign budget and pay a 15% platform fee on each campaign.",
  },
  {
    q: "5. How do brands launch and fund a campaign?",
    a: "After the intro call, brands create a campaign, choose clipping or creator, set the budget, rate and slots, and fund it.",
  },
  {
    q: "6. How do editors and creators get paid?",
    a: "Both earn per 1,000 verified views, up to the maximum shown on the campaign. Earnings are settled via UPI after views are verified.",
  },
];

/* ─── Page shell ─────────────────────────────────────────── */
export default function Home() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-paper dark:bg-[#070b14]" aria-busy="true" />}>
      <HomeContent />
    </Suspense>
  );
}

/* ─── Main content ───────────────────────────────────────── */
function getFlowFromParam(param: string | null): "creator" | "editor" | "admin" {
  if (param === "admin-login") return "admin";
  if (param?.startsWith("editor-") || param?.startsWith("clipper-") || param?.startsWith("ugc-")) return "editor";
  return "creator";
}

function isBrandAuthParam(param: string | null): boolean {
  return (
    param === "creator-login" ||
    param === "creator-create" ||
    param === "brand-login" ||
    param === "brand-create"
  );
}

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = searchParams.get("auth");
  const isBrandRedirect = isBrandAuthParam(auth);
  const isAuthFlow =
    !isBrandRedirect &&
    (auth === "editor-login" || auth === "editor-create" ||
    auth === "ugc-create" ||
    auth === "clipper-login" || auth === "clipper-create" ||
    auth === "admin-login" || auth === "login" || auth === "signin");

  const initialFlow = getFlowFromParam(auth);
  const [authOpen, setAuthOpen] = useState(isAuthFlow);
  const [authMode, setAuthMode] = useState<"create" | "login">(
    initialFlow === "admin" ? "login" : auth?.endsWith("-login") || auth === "login" || auth === "signin" ? "login" : "create"
  );
  const [authFlow, setAuthFlow] = useState<"creator" | "editor" | "admin">(initialFlow);
  const [earnerType, setEarnerType] = useState<"EDITOR" | "UGC_CREATOR">(
    auth === "ugc-create" ? "UGC_CREATOR" : "EDITOR"
  );
  const [form, setForm] = useState({
    name: "",
    email: "",
    username: "",
    password: "",
    phoneNumber: "",
    upiId: "",
    otherSoftware: "",
    followerCount: "",
    socialHandle: "",
  });
  const [selectedSoftware, setSelectedSoftware] = useState<string[]>(["CapCut"]);
  const [authNotice, setAuthNotice] = useState("");
  const [campaigns, setCampaigns] = useState<CampaignCardData[]>([]);
  const [campaignTypeFilter, setCampaignTypeFilter] = useState<"ALL" | "CLIPPING" | "UGC">("ALL");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const softwareOptions = ["VN", "CapCut", "Premiere Pro", "After Effects", "DaVinci Resolve", "Alight Motion", "InShot"];

  const toggleSoftware = (tool: string) => {
    setSelectedSoftware((prev) =>
      prev.includes(tool) ? prev.filter((item) => item !== tool) : [...prev, tool]
    );
  };

  useEffect(() => {
    if (isBrandRedirect) {
      router.replace("/book-a-call");
    }
  }, [isBrandRedirect, router]);

  useEffect(() => {
    const handleOpenAuth = (e: Event) => {
      const customEvent = e as CustomEvent<{
        mode?: "create" | "login";
        flow?: "creator" | "editor" | "admin";
        earnerType?: "EDITOR" | "UGC_CREATOR";
      }>;
      if (customEvent.detail?.flow === "creator") {
        router.push("/book-a-call");
        return;
      }
      if (customEvent.detail?.mode) setAuthMode(customEvent.detail.mode);
      if (customEvent.detail?.flow) setAuthFlow(customEvent.detail.flow);
      if (customEvent.detail?.earnerType) setEarnerType(customEvent.detail.earnerType);
      setAuthNotice("");
      setAuthOpen(true);
    };
    window.addEventListener("open-auth", handleOpenAuth);
    return () => window.removeEventListener("open-auth", handleOpenAuth);
  }, [router]);

  useEffect(() => {
    if (isAuthFlow && auth) {
      const flow = getFlowFromParam(auth);
      setAuthFlow(flow);
      setAuthMode(flow === "admin" ? "login" : auth.endsWith("-login") || auth === "login" || auth === "signin" ? "login" : "create");
      if (auth === "ugc-create") setEarnerType("UGC_CREATOR");
      else if (auth === "editor-create") setEarnerType("EDITOR");
      setAuthOpen(true);
    }
  }, [auth, isAuthFlow]);

  useEffect(() => {
    api<CampaignCardData[]>("/campaigns")
      .then((data) => setCampaigns(Array.isArray(data) && data.length > 0 ? data : fallbackCampaigns))
      .catch(() => setCampaigns(fallbackCampaigns));
  }, []);

  const applyField = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice("");
    try {
      if (authMode === "create") {
        if (!form.username.trim() || !form.email.trim() || !form.password.trim()) {
          setAuthNotice("Please provide all required fields.");
          return;
        }
        if (authFlow === "editor" && (!form.phoneNumber.trim() || !form.upiId.trim())) {
          setAuthNotice("Please enter your Phone Number and UPI ID for manual payouts.");
          return;
        }
        const combinedSoftware = [
          ...selectedSoftware,
          ...form.otherSoftware
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        ];
        if (authFlow === "editor" && earnerType === "EDITOR" && combinedSoftware.length === 0) {
          setAuthNotice("Please select or enter at least one editing software/app (e.g. VN, CapCut).");
          return;
        }
        const parsedFollowers = form.followerCount.trim() ? Number(form.followerCount.trim()) : undefined;
        if (
          authFlow === "editor" &&
          earnerType === "UGC_CREATOR" &&
          (parsedFollowers === undefined || Number.isNaN(parsedFollowers) || parsedFollowers < 0)
        ) {
          setAuthNotice("Please enter your follower count.");
          return;
        }
        if (authFlow === "editor" && earnerType === "UGC_CREATOR" && !form.socialHandle.trim()) {
          setAuthNotice("Please enter your social media handle or profile link.");
          return;
        }
        const role = authFlow === "editor" ? "EDITOR" : "CREATOR";
        const fakeSupabaseId = "sb_" + Math.random().toString(36).substring(2, 11);
        const user = await authApi<UserSession>("/auth/register", {
          supabaseId: fakeSupabaseId,
          email: form.email.trim(),
          name: form.username.trim(),
          username: form.username.trim(),
          password: form.password,
          role,
          ...(authFlow === "editor"
            ? {
                phoneNumber: form.phoneNumber.trim(),
                upiId: form.upiId.trim(),
                earnerType,
                ...(earnerType === "EDITOR"
                  ? { editingSoftware: combinedSoftware }
                  : {
                      followerCount: Math.max(0, Math.floor(parsedFollowers!)),
                      socialHandle: form.socialHandle.trim(),
                    }),
              }
            : {}),
        });
        const token = "creatorflow_token_" + user.id;
        setAuthData(token, user);
        window.location.href = role === "EDITOR" ? "/editor" : "/creator";
      } else {
        const expectedRole = authFlow === "admin" ? "ADMIN" : authFlow === "editor" ? "EDITOR" : "CREATOR";
        const res = await authApi<{ token: string; user: UserSession }>("/auth/login", {
          username: form.username.trim(),
          password: form.password,
        });
        if (res.user.role !== expectedRole) {
          setAuthNotice(`This is a ${res.user.role} account. Please use the correct sign-in section.`);
          return;
        }
        setAuthData(res.token, res.user);
        window.location.href =
          res.user.role === "ADMIN" ? "/admin/settings" :
            res.user.role === "EDITOR" ? "/editor" : "/creator";
      }
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : "Authentication failed");
    }
  };

  return (
    <div className="relative min-h-screen bg-[#f8f9fb] dark:bg-[#070b14] text-neutral-900 dark:text-neutral-100 transition-colors duration-300">
      {/* ─── FLOATING NEURAL SYNAPSE BACKGROUND ─── */}
      <NeuralBackground />

      <PublicNav />

      <main className="relative z-10 overflow-hidden">
        {/* ══════════════════════════════════════════════════
            1. HERO SECTION (REFERENCE EXACT)
        ══════════════════════════════════════════════════ */}
        <HeroSectionExact />

        {/* ══════════════════════════════════════════════════
            2. 3-STEP WORKFLOW CARDS: 01, 02, 03
        ══════════════════════════════════════════════════ */}
        {/* <div id="how-it-works">
          <WorkflowStepCards />
        </div> */}

        {/* ══════════════════════════════════════════════════
            3. LIVE MARKETPLACE: OPEN CAMPAIGNS & CAMPAIGNS LIST
        ══════════════════════════════════════════════════ */}
        <section id="campaigns" className="py-10 lg:py-16 bg-transparent transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            {/* Open Campaigns Banner */}
            <OpenCampaignsBanner />

            {/* Live Campaign Cards Grid */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
                    Live Open Campaigns
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1 font-medium">
                    Clip a long video, or make your own reel about a brand. Earn on every verified view.
                  </p>
                </div>
                <Link
                  href="/?auth=editor-create"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 hover:underline shrink-0"
                >
                  <span>Browse all campaigns ({campaigns.length})</span>
                  <ArrowRight size={13} />
                </Link>
              </div>

              {(() => {
                const clippingCount = campaigns.filter((c) => (c.campaignType || "CLIPPING") !== "UGC").length;
                const ugcCount = campaigns.filter((c) => c.campaignType === "UGC").length;
                const visibleCampaigns = campaigns.filter((c) => {
                  if (campaignTypeFilter === "ALL") return true;
                  if (campaignTypeFilter === "UGC") return c.campaignType === "UGC";
                  return (c.campaignType || "CLIPPING") !== "UGC";
                });
                return (
                  <>
                    <div className="mb-6 inline-flex flex-wrap items-center gap-1 rounded-full border border-neutral-200/80 dark:border-white/10 bg-white dark:bg-white/5 p-1 shadow-xs">
                      <button
                        type="button"
                        onClick={() => setCampaignTypeFilter("ALL")}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          campaignTypeFilter === "ALL"
                            ? "bg-[#0c142b] text-white shadow-xs dark:bg-white dark:text-[#0c142b]"
                            : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-950"
                        }`}
                      >
                        <span>All</span>
                        <span className="opacity-75 text-[11px]">{campaigns.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCampaignTypeFilter("CLIPPING")}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          campaignTypeFilter === "CLIPPING"
                            ? "bg-[#0c142b] text-white shadow-xs dark:bg-white dark:text-[#0c142b]"
                            : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-950"
                        }`}
                      >
                        <Scissors size={12} />
                        <span>Clipping</span>
                        <span className="opacity-75 text-[11px]">{clippingCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCampaignTypeFilter("UGC")}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          campaignTypeFilter === "UGC"
                            ? "bg-[#0c142b] text-white shadow-xs dark:bg-white dark:text-[#0c142b]"
                            : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-950"
                        }`}
                      >
                        <CircleDot size={12} />
                        <span>Creator · UGC</span>
                        <span className="opacity-75 text-[11px]">{ugcCount}</span>
                      </button>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {visibleCampaigns.map((camp) => (
                        <CampaignCard key={camp.id} campaign={camp} />
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            4. FOR BRANDS & CREATORS / FOR EDITORS & CLIPPERS
        ══════════════════════════════════════════════════ */}
        <SplitAudienceCards />

        {/* ══════════════════════════════════════════════════
            5. FREQUENTLY ASKED QUESTIONS
        ══════════════════════════════════════════════════ */}
        <div id="pricing">
          <FaqSectionExact />
        </div>
      </main>

      <div className="relative z-10">
        <Footer />
      </div>

      {/* ══════════════════════════════════════════════════
          AUTHENTICATION MODAL
      ══════════════════════════════════════════════════ */}
      {authOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setAuthOpen(false);
              if (typeof window !== "undefined" && window.location.search) {
                window.history.replaceState(null, "", window.location.pathname);
              }
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md"
        >
          <div className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[28px] p-6 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 dark:bg-[#0c1829]">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-600 dark:text-blue-400">Reviral access</p>
                <h3 className="mt-1 text-2xl font-black tracking-[-0.05em] text-neutral-900 dark:text-white">
                  {authFlow === "admin"
                    ? "Admin"
                    : authMode === "create"
                    ? earnerType === "UGC_CREATOR"
                      ? "Creator / Influencer"
                      : "Editor"
                    : "Editor / Creator"}{" "}
                  {authMode === "create" ? "Sign up" : "Sign in"}
                </h3>
              </div>
              <button
                onClick={() => {
                  setAuthOpen(false);
                  if (typeof window !== "undefined" && window.location.search) {
                    window.history.replaceState(null, "", window.location.pathname);
                  }
                }}
                className="rounded-full bg-neutral-100 dark:bg-white/10 p-2 text-neutral-700 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/20 transition"
              >
                <X size={16} />
              </button>
            </div>

            {authFlow !== "admin" && (
              <div className="mb-5 flex rounded-full bg-neutral-100 dark:bg-white/10 p-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <button
                  type="button"
                  className={`flex-1 rounded-full px-3 py-1.5 transition-all ${authMode === "login"
                    ? "bg-[#0a1128] text-white shadow font-bold dark:bg-white dark:text-black"
                    : "hover:text-neutral-900 dark:hover:text-white"
                    }`}
                  onClick={() => { setAuthMode("login"); setAuthNotice(""); }}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={`flex-1 rounded-full px-3 py-1.5 transition-all ${authMode === "create"
                    ? "bg-[#0a1128] text-white shadow font-bold dark:bg-white dark:text-black"
                    : "hover:text-neutral-900 dark:hover:text-white"
                    }`}
                  onClick={() => { setAuthMode("create"); setAuthNotice(""); }}
                >
                  Create account
                </button>
              </div>
            )}

            {authNotice && (
              <p className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400">
                {authNotice}
              </p>
            )}

            <form onSubmit={submitAuth} className="space-y-4">
              {authMode === "create" && authFlow === "editor" && (
                <div className="space-y-2">
                  <span className="block text-[11px] font-black uppercase tracking-wider text-neutral-500">
                    Choose how you earn
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => { setEarnerType("EDITOR"); setAuthNotice(""); }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        earnerType === "EDITOR"
                          ? "border-[#0a1128] bg-[#eef2ff] dark:border-white dark:bg-white/10 ring-1 ring-[#0a1128] dark:ring-white"
                          : "border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 hover:border-neutral-300"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-black text-xs text-neutral-900 dark:text-white">
                        <Scissors size={13} className="text-blue-600 dark:text-sky-400" />
                        <span>Join as Editor</span>
                      </div>
                      <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                        Cut clips from long videos &amp; earn per view
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => { setEarnerType("UGC_CREATOR"); setAuthNotice(""); }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        earnerType === "UGC_CREATOR"
                          ? "border-[#0a1128] bg-[#eef2ff] dark:border-white dark:bg-white/10 ring-1 ring-[#0a1128] dark:ring-white"
                          : "border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 hover:border-neutral-300"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-black text-xs text-neutral-900 dark:text-white">
                        <CircleDot size={13} className="text-blue-600 dark:text-sky-400" />
                        <span>Join as Creator</span>
                      </div>
                      <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                        UGC &amp; influencers: make reels about brands
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {authMode === "create" && (
                <label className="block">
                  <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-500">Email</span>
                  <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3 py-2.5">
                    <Mail className="text-blue-600 dark:text-blue-400" size={16} />
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => applyField("email", e.target.value)}
                      placeholder="john@example.com"
                      className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                    />
                  </div>
                </label>
              )}

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-500">Username</span>
                <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3 py-2.5">
                  <CircleUserRound className="text-blue-600 dark:text-blue-400" size={16} />
                  <input
                    required
                    value={form.username}
                    onChange={(e) => applyField("username", e.target.value)}
                    placeholder={authFlow === "admin" ? "admin" : "johndoe"}
                    className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                  />
                </div>
              </label>

              {authMode === "create" && authFlow === "editor" && (
                <>
                  {earnerType === "EDITOR" ? (
                    <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-white/5 p-3.5">
                      <span className="block text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                        Editing Software / App Used *
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {softwareOptions.map((tool) => {
                          const selected = selectedSoftware.includes(tool);
                          return (
                            <button
                              key={tool}
                              type="button"
                              onClick={() => toggleSoftware(tool)}
                              className={`rounded-full px-3 py-1 text-[11px] font-bold transition border ${
                                selected
                                  ? "bg-[#0a1128] text-white border-[#0a1128] dark:bg-white dark:text-black"
                                  : "bg-white dark:bg-white/5 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-white/10 hover:border-neutral-400"
                              }`}
                            >
                              {tool}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        value={form.otherSoftware}
                        onChange={(e) => applyField("otherSoftware", e.target.value)}
                        placeholder="Other software/app (e.g. Final Cut Pro, Filmora)"
                        className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2 text-xs outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                      />
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-white/5 p-3.5">
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                          Followers Count *
                        </span>
                        <input
                          required
                          type="number"
                          min={0}
                          value={form.followerCount}
                          onChange={(e) => applyField("followerCount", e.target.value)}
                          placeholder="e.g. 850 or 5400"
                          className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2 text-sm outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                          Social Media Handle / Link *
                        </span>
                        <input
                          required
                          type="text"
                          value={form.socialHandle}
                          onChange={(e) => applyField("socialHandle", e.target.value)}
                          placeholder="@yourhandle or https://instagram.com/yourhandle"
                          className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2 text-sm outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                        />
                      </label>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-500">Phone Number *</span>
                      <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3 py-2.5">
                        <Phone className="text-blue-600 dark:text-blue-400 shrink-0" size={15} />
                        <input
                          required
                          type="tel"
                          value={form.phoneNumber}
                          onChange={(e) => applyField("phoneNumber", e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                        />
                      </div>
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-500">UPI ID *</span>
                      <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3 py-2.5">
                        <IndianRupee className="text-emerald-600 dark:text-emerald-400 shrink-0" size={15} />
                        <input
                          required
                          type="text"
                          value={form.upiId}
                          onChange={(e) => applyField("upiId", e.target.value)}
                          placeholder="name@okaxis"
                          className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                        />
                      </div>
                    </label>
                  </div>
                </>
              )}

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-500">Password</span>
                <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3 py-2.5">
                  <ShieldCheck className="text-blue-600 dark:text-blue-400" size={16} />
                  <input
                    required
                    type="password"
                    value={form.password}
                    onChange={(e) => applyField("password", e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400 text-neutral-900 dark:text-white"
                  />
                </div>
              </label>

              <button className="w-full rounded-full bg-[#0a1128] hover:bg-[#101c3b] dark:bg-white dark:text-neutral-950 py-3 font-bold text-white transition shadow-lg">
                {authMode === "create" ? "Join as " : "Sign in as "}
                {authFlow === "admin"
                  ? "Admin"
                  : authFlow === "editor"
                  ? authMode === "create"
                    ? earnerType === "UGC_CREATOR"
                      ? "Creator"
                      : "Editor"
                    : "Editor / Creator"
                  : "Brand"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
