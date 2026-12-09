"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function OpenCampaignsBanner() {
  return (
    <div className="relative rounded-[28px] bg-gradient-to-r from-[#070e24] via-[#0d1c42] to-[#12193b] p-8 sm:p-10 lg:p-12 text-white overflow-hidden border border-white/10 shadow-2xl flex flex-col items-center justify-center text-center">
      {/* Subtle Ambient Glowing Wave / Ribbon in Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-60">
        <svg
          className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[900px] h-[300px]"
          viewBox="0 0 800 300"
          fill="none"
        >
          <path
            d="M-50 150 Q 150 280, 350 120 T 750 150"
            stroke="url(#blueWaveGlow)"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          <defs>
            <linearGradient id="blueWaveGlow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#818cf8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="0.4" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* ══════════════════════════════════════════════════
          CENTERED TEXT AND CTA
      ══════════════════════════════════════════════════ */}
      <div className="relative z-10 max-w-xl mx-auto flex flex-col items-center text-center">
        <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
          Open Campaigns
        </h2>
        <p className="text-sm text-neutral-300 mt-2.5 font-medium leading-relaxed">
          Apply, edit, post, and earn from real verified views.
        </p>

        <div className="mt-6">
          <Link
            href="/?auth=editor-create"
            className="inline-flex items-center gap-2 rounded-full border border-white/40 hover:border-white text-white bg-white/5 hover:bg-white/15 px-6 py-3 text-xs font-black transition-all shadow-md active:scale-98"
          >
            <span>Browse all campaigns</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
