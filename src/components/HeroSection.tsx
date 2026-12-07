"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight } from "lucide-react";

const CYCLING_QUESTIONS = [
  "What time is breakfast served?",
  "Can I order lunch?",
  "Any fun activities?",
  "Local attractions",
];

export default function HeroSection() {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentText = CYCLING_QUESTIONS[questionIdx];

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
      setQuestionIdx((i) => (i + 1) % CYCLING_QUESTIONS.length);
    }, 260);
    return () => clearTimeout(t);
  }, [charCount, isDeleting, questionIdx]);

  const typedPreview = CYCLING_QUESTIONS[questionIdx].slice(0, charCount);

  return (
    <section className="border-b border-[#F5EDE2]/[0.14] bg-[#0B2030] py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <span className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-3 py-1.5 text-[#E2705A]">
              HOTEL AURELIA GRAND · DESERT EDITION
            </span>
            <span className="desert-mono text-[#F5EDE2]/55">
              HYBRID RETRIEVAL · 0.22 GATE · DIAL 0 HANDOFF
            </span>
          </div>

          <h1 className="font-desert-display text-[clamp(3.25rem,10vw,8.5rem)] text-[#F5EDE2]">
            THE{" "}
            <span className="desert-flourish text-[#E2705A]">Always-On</span>{" "}
            <span className="block">CONCIERGE</span>
          </h1>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 items-center gap-10 border-t border-[#F5EDE2]/[0.14] pt-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-between lg:col-span-6"
          >
            <p className="font-desert-body text-[15px] text-[#F5EDE2]/85 sm:text-[16px]">
              Warm editorial guest intelligence grounded exclusively in Hotel
              Aurelia Grand’s ten verified property dossiers. Powered by hybrid
              semantic-lexical retrieval, casual query expansion, and
              deterministic scope protection.
            </p>

            {/* Recessed Inquiry Preview Bar */}
            <div className="mt-7 flex flex-wrap items-center gap-3 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-4 py-3.5">
              <span className="desert-mono rounded-[2px] bg-[#C64A32] px-2.5 py-1 text-[#F5EDE2]">
                GUEST
              </span>
              <p className="font-desert-body text-[15px] text-[#F5EDE2]">
                “{typedPreview}
                <span className="desert-cursor" aria-hidden="true" />”
              </p>
            </div>

            {/* Coral Primary + Dark Hairline Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#concierge"
                className="desert-mono inline-flex items-center gap-2.5 rounded-[2px] bg-[#C64A32] px-6 py-4 text-[#F5EDE2] transition-colors duration-200 hover:bg-[#A83D28]"
              >
                OPEN CONCIERGE DESK
                <ArrowDownRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="#evaluation"
                className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-6 py-4 text-[#F5EDE2] transition-colors duration-200 hover:border-[#E2705A] hover:text-[#E2705A]"
              >
                30-QUERY EVALUATION
              </a>
            </div>

            {/* Hairline Telemetry Strip */}
            <div className="mt-10 grid grid-cols-3 divide-x divide-[#F5EDE2]/[0.14] rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F]">
              <div className="p-4">
                <span className="font-desert-display block text-2xl text-[#E2705A] sm:text-3xl">
                  100%
                </span>
                <span className="desert-mono mt-1 block text-[#F5EDE2]/55">
                  HIT@6
                </span>
              </div>
              <div className="p-4">
                <span className="font-desert-display block text-2xl text-[#F5EDE2] sm:text-3xl">
                  0.22
                </span>
                <span className="desert-mono mt-1 block text-[#F5EDE2]/55">
                  HYBRID GATE
                </span>
              </div>
              <div className="p-4">
                <span className="font-desert-display block text-2xl text-[#E2705A] sm:text-3xl">
                  24 / 7
                </span>
                <span className="desert-mono mt-1 block text-[#F5EDE2]/55">
                  DIAL 0 DESK
                </span>
              </div>
            </div>
          </motion.div>

          {/* Warm Desert Architectural Property Photography */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="group overflow-hidden rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] p-2.5">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-[#F5EDE2]/[0.14]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=85"
                  alt="Hotel Aurelia Grand architectural twilight exterior"
                  className="desert-photo h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1">
                <span className="desert-mono text-[#F5EDE2]">
                  480 AURELIA PROMENADE
                </span>
                <span className="desert-mono text-[#E2705A]">
                  10 VERIFIED DOSSIERS · DIAL 0
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
