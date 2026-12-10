"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
}

const faqs: FaqItem[] = [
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

export function FaqSectionExact() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (i: number) => {
    setOpenIndex((prev) => (prev === i ? null : i));
  };

  return (
    <section className="py-12 lg:py-20 bg-transparent transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-neutral-400 dark:text-neutral-500 mb-2">
            QUESTIONS
          </p>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900 dark:text-white">
            Frequently Asked Questions.
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-xs transition-colors dark:border-white/10 dark:bg-[#0c182b]"
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="w-full flex items-center justify-between text-left font-bold text-sm sm:text-base text-neutral-900 dark:text-white transition-opacity hover:opacity-80"
                  aria-expanded={isOpen}
                >
                  <span>{faq.q}</span>
                  <span className="ml-4 shrink-0 text-neutral-400 dark:text-neutral-500">
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </span>
                </button>
                {isOpen && (
                  <p className="mt-3 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed font-medium pt-2 border-t border-neutral-100 dark:border-white/5">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
