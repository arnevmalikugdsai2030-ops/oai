"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";

// Each answer, score and citation is the real top-1 retrieval result for its question
// (top-5, measured locally on data/vector_index.json, 7 Dec 2026). Re-measure if the KB changes.
const HERO_EXAMPLES = [
  {
    question: "What time is checkout?",
    answer: ["Standard check-out is ", "12:00 PM (noon)", "; check-in begins at 3:00 PM."],
    score: 0.593,
    cite: "02_checkin_checkout_policies.md, Standard Check-In & Check-Out Times",
  },
  {
    question: "Can I book an airport shuttle?",
    answer: ["Yes: ", "$35 per adult one-way", ", every hour 5:00 AM–11:00 PM. Reserve 4 hours ahead (dial 0)."],
    score: 0.588,
    cite: "08_airport_shuttle_transport.md, Scheduled Airport Shuttle Service",
  },
  {
    question: "wen is brekfast",
    answer: ["Breakfast is at The Veranda Brasserie, ", "6:30–10:30 AM", " on weekdays and until 11:00 AM on weekends."],
    score: 0.73,
    cite: "03_dining_and_breakfast.md, Daily Breakfast at The Veranda Brasserie",
  },
];

export default function HeroSection() {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentText = HERO_EXAMPLES[questionIdx].question;

    if (!isDeleting && charCount < currentText.length) {
      const t = setTimeout(() => setCharCount((c) => c + 1), 46);
      return () => clearTimeout(t);
    }

    if (!isDeleting && charCount === currentText.length) {
      const t = setTimeout(() => setIsDeleting(true), 1750);
      return () => clearTimeout(t);
    }

    if (isDeleting && charCount > 0) {
      const t = setTimeout(() => setCharCount((c) => c - 1), 24);
      return () => clearTimeout(t);
    }

    const t = setTimeout(() => {
      setIsDeleting(false);
      setQuestionIdx((i) => (i + 1) % HERO_EXAMPLES.length);
    }, 260);
    return () => clearTimeout(t);
  }, [charCount, isDeleting, questionIdx]);

  const example = HERO_EXAMPLES[questionIdx];
  const typedPreview = example.question.slice(0, charCount);

  return (
    <section className="relative overflow-hidden bg-[#0f172a] pt-32 pb-24 text-white sm:pt-40 sm:pb-32">
      {/* 1px Architectural Grid Overlay faded at edges */}
      <div className="grid-overlay-dark pointer-events-none absolute inset-0 z-0" />

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12">
          {/* Editorial Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="glass-soft mb-7 inline-flex items-center gap-2.5 rounded-full px-4 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#6366f1]" />
              <span className="eyebrow-display text-slate-200">
                Hotel Aurelia Grand · Hospitality Intelligence
              </span>
            </div>

            <h1 className="font-editorial text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl">
              The Always-On{" "}
              <span className="bg-gradient-to-r from-indigo-300 via-white to-slate-300 bg-clip-text text-transparent">
                Concierge
              </span>{" "}
              for Modern Luxury.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
              Enterprise-grade guest assistance grounded exclusively in Hotel
              Aurelia Grand’s verified property dossiers. Powered by{" "}
              <span className="font-medium text-white">MiniLM-L6-v2</span>{" "}
              vector retrieval, a deterministic{" "}
              <span className="font-brand font-medium text-indigo-300">
                0.28
              </span>{" "}
              relevance gate, and concise inline citations.
            </p>

            {/* Cycling Guest Query Typing Indicator */}
            <div className="glass-soft mt-7 flex items-center gap-3 rounded-2xl px-4 py-3.5">
              <span className="font-brand shrink-0 rounded-lg bg-[#6366f1]/20 px-2.5 py-1 text-[11px] font-semibold tracking-tight text-indigo-300">
                GUEST ASKED
              </span>
              <p className="min-w-0 truncate font-sans text-sm text-slate-100 sm:text-base" aria-live="off">
                “{typedPreview}
                <span className="typing-cursor" aria-hidden="true" />”
              </p>
            </div>

            {/* CTAs */}
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="#concierge"
                className="font-brand inline-flex items-center gap-2.5 rounded-full bg-[#6366f1] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#6366f1]/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4f46e5] focus:ring-2 focus:ring-[#6366f1] focus:ring-offset-2 focus:ring-offset-[#0f172a] focus:outline-none"
              >
                Open Concierge Studio
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href="#evaluation"
                className="glass-soft font-brand inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-medium text-slate-100 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10"
              >
                Run 30-Query Benchmark
              </a>
            </div>

            {/* Trust Metrics Row */}
            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-7">
              <div>
                <p className="font-brand text-2xl font-bold tracking-tight text-white">
                  25 / 25
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Retrieval hit@5 on test set
                </p>
              </div>
              <div>
                <p className="font-brand text-2xl font-bold tracking-tight text-indigo-300">
                  cos ≥ 0.28
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Relevance gate
                </p>
              </div>
              <div>
                <p className="font-brand text-2xl font-bold tracking-tight text-white">
                  24 / 7
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Front Desk Handoff (Dial 0)
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Atmospheric Visual Frame with Ambient Outer Glow */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="relative lg:col-span-5"
          >
            <div
              className="ambient-outer-glow pointer-events-none absolute -inset-4 rounded-3xl"
              aria-hidden="true"
            />
            <div className="glass-strong relative overflow-hidden rounded-3xl p-3">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=85"
                  alt="Hotel Aurelia Grand architectural evening facade"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(15,23,42,0.1) 0%, rgba(15,23,42,0.55) 60%, rgba(15,23,42,0.92) 100%)",
                  }}
                />

                {/* Overlay Atmospheric Telemetry Card */}
                <div className="glass-strong absolute right-4 bottom-4 left-4 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="eyebrow-display text-[10px] text-indigo-300">
                      Grounded Response Preview
                    </span>
                    <span className="font-brand inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      cos = {example.score.toFixed(3)}
                    </span>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={questionIdx}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.3 }}
                    >
                      <p className="mt-2 text-sm leading-relaxed text-slate-100">
                        “{example.answer[0]}
                        <strong className="font-semibold text-white">
                          {example.answer[1]}
                        </strong>
                        {example.answer[2]}”
                      </p>
                      <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-400">
                        <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-[#6366f1]" />
                        <span className="font-brand">[{example.cite}]</span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
