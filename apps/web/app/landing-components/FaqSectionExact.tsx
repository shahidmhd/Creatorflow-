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
    a: "Reviral is a performance-based content distribution marketplace. Brands, film/music creators, and youtube creators share official content, and editors and clipping pages turn it into short clips that reach new audiences. Everyone is rewarded for real results.",
  },
  {
    q: "2. Who can join Reviral, and is it free?",
    a: "Video editors, clipping pages and micro-influencers can join, starting in Kerala. It is free for editors and clipping pages, and nothing is deducted from what they earn. To get started, join our WhatsApp community through the link on our Instagram page, where we announce new campaigns.",
  },
  {
    q: "3. How does Reviral charge brands?",
    a: "Reviral charges a 15% platform fee on each campaign. Brands set their own campaign budget and approve content before it goes live, and spend never goes beyond the budget they set.",
  },
  {
    q: "4. How do brands launch and fund a campaign?",
    a: "Share what you want promoted, the official material to clip and your budget. Once the campaign is funded, it goes live to our community of editors and clipping pages. You can follow how it is performing along the way.",
  },
  {
    q: "5. How do editors get paid?",
    a: "Editors earn based on the verified views their clips deliver. Views are checked before anything is paid, and earnings are credited weekly.",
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
