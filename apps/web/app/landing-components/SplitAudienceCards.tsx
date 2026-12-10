"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

export function SplitAudienceCards() {
  return (
    <section className="py-6 lg:py-10 bg-transparent transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ══════════════════════════════════════════════════
              CARD 1: FOR BRANDS & CONTENT OWNERS
          ══════════════════════════════════════════════════ */}
          <div
            id="for-brands"
            className="rounded-[28px] bg-gradient-to-br from-[#0e2356] via-[#0a1940] to-[#06112d] p-8 sm:p-9 text-white relative overflow-hidden border border-white/10 shadow-xl flex flex-col justify-between min-h-[380px]"
          >
            <div className="absolute right-0 top-0 h-44 w-44 bg-blue-500/15 blur-3xl rounded-full pointer-events-none" />

            <div className="relative z-10">
              <span className="text-[11px] font-black tracking-widest text-[#8ba8e8] uppercase">
                FOR BRANDS &amp; CONTENT OWNERS
              </span>
              <h3 className="text-2xl sm:text-[1.7rem] font-black tracking-tight text-white mt-3 leading-snug">
                Pay only for views that actually happen.
              </h3>
              <p className="text-sm leading-relaxed text-neutral-300 mt-3 font-medium">
                Podcasts, trailers, songs or a product to promote: editors clip your videos and creators talk about your brand. If a video gets no views, it costs you nothing.
              </p>
            </div>

            <div className="relative z-10 mt-8">
              <Link
                href="/book-a-call"
                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-neutral-100 text-[#0c1a3e] px-6 py-3 text-xs font-black shadow-lg transition-transform active:scale-[0.98]"
              >
                <span>Start a campaign</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════
              CARD 2: FOR EDITORS & CLIPPERS
          ══════════════════════════════════════════════════ */}
          <div
            id="for-editors"
            className="rounded-[28px] bg-[#edf2ff] dark:bg-[#0f172e] p-8 sm:p-9 relative overflow-hidden border border-blue-200/70 dark:border-blue-900/30 shadow-xl flex flex-col justify-between min-h-[380px]"
          >
            <div className="relative z-10">
              <span className="text-[11px] font-black tracking-widest text-[#4b6cb7] dark:text-sky-400 uppercase">
                FOR EDITORS &amp; CLIPPERS
              </span>
              <h3 className="text-2xl sm:text-[1.7rem] font-black tracking-tight text-neutral-900 dark:text-white mt-3 leading-snug">
                Turn your editing skill into steady income.
              </h3>
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300 mt-3 font-medium">
                Pick a clipping campaign in your favourite niche, cut, post, and get your verified view earnings paid directly via UPI.
              </p>
            </div>

            <div className="relative z-10 mt-8">
              <Link
                href="/?auth=editor-create"
                className="inline-flex items-center gap-2 rounded-full bg-[#0c142b] hover:bg-[#142045] text-white dark:bg-white dark:text-[#0c142b] px-6 py-3 text-xs font-black shadow-lg transition-transform active:scale-[0.98] w-fit"
              >
                <span>Start clipping</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════
              CARD 3: NEW · FOR CREATORS & INFLUENCERS
          ══════════════════════════════════════════════════ */}
          <div
            id="for-creators"
            className="rounded-[28px] bg-white dark:bg-[#0c1829] p-8 sm:p-9 relative overflow-hidden border border-neutral-200/90 dark:border-white/10 shadow-xl flex flex-col justify-between min-h-[380px]"
          >
            <div className="relative z-10">
              <span className="text-[11px] font-black tracking-widest text-[#2b4d9e] dark:text-sky-400 uppercase">
                NEW · FOR CREATORS &amp; INFLUENCERS
              </span>
              <h3 className="text-2xl sm:text-[1.7rem] font-black tracking-tight text-neutral-900 dark:text-white mt-3 leading-snug">
                Get paid by brands, even with a small following.
              </h3>
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300 mt-3 font-medium">
                Make your own reel about a brand&apos;s product, post it on your page, and earn per 1,000 verified views.
              </p>

              <ul className="mt-4 space-y-2 text-xs font-bold text-neutral-700 dark:text-neutral-200">
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#234791] dark:text-sky-400 shrink-0" />
                  <span>No minimum follower count</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#234791] dark:text-sky-400 shrink-0" />
                  <span>Your style, your language</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#234791] dark:text-sky-400 shrink-0" />
                  <span>Brand approves before you post</span>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8">
              <Link
                href="/?auth=ugc-create"
                className="inline-flex items-center gap-2 rounded-full bg-[#234791] hover:bg-[#1b3975] text-white px-6 py-3 text-xs font-black shadow-lg transition-transform active:scale-[0.98] w-fit"
              >
                <span>Join as creator</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
