"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface NavbarProps {
  geminiConfigured: boolean | null;
}

const NAV_ITEMS = [
  { id: "concierge", label: "CONCIERGE", href: "#concierge" },
  { id: "architecture", label: "ARCHITECTURE", href: "#architecture" },
  { id: "knowledge-base", label: "KNOWLEDGE BASE", href: "#knowledge-base" },
  { id: "evaluation", label: "EVALUATION", href: "#evaluation" },
];

export default function Navbar({ geminiConfigured }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<string>("");

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);

      // getBoundingClientRect, not offsetTop: some sections sit inside positioned
      // wrappers, so offsetTop is relative to them and lit up the wrong item.
      let current = "";
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 180) {
          current = item.id;
        }
      }
      setActiveNav(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-white/10 bg-[#0f172a]/90 py-3.5 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent py-5"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
        <a href="#" className="group flex items-center gap-3.5">
          {/* Minimal geometric hotel emblem with 180-degree rotation on hover */}
          <div className="glass-soft flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-300 group-hover:border-[#6366f1]/60">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5 text-white transition-transform duration-500 group-hover:rotate-180"
              aria-hidden="true"
            >
              <path
                d="M12 2.5L20 12L12 21.5L4 12L12 2.5Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M12 7L15.5 12L12 17L8.5 12L12 7Z"
                stroke="#6366f1"
                strokeWidth="1.5"
              />
              <circle cx="12" cy="12" r="1.25" fill="currentColor" />
            </svg>
          </div>

          <div className="flex flex-col">
            <span className="font-brand text-sm font-bold tracking-tight text-white">
              Hotel Aurelia Grand
            </span>
            <span className="eyebrow-display mt-0.5 hidden text-[10px] text-slate-400 sm:block">
              Always-On Concierge
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-2 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setActiveNav(item.id)}
                className={`font-brand relative rounded-full px-4 py-2 text-[11px] font-semibold tracking-[0.12em] transition-colors duration-200 ${
                  isActive ? "text-white" : "text-slate-300 hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeNav"
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 32,
                    }}
                    className="absolute inset-0 -z-10 rounded-full border border-[#6366f1]/45 bg-[#6366f1]/20"
                  />
                )}
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="glass-soft hidden items-center gap-2 rounded-full px-3.5 py-1.5 sm:flex">
            <span
              className={`h-2 w-2 rounded-full ${
                geminiConfigured === false
                  ? "bg-amber-400"
                  : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]"
              }`}
            />
            <span className="font-brand text-[11px] font-medium tracking-tight text-slate-200">
              {geminiConfigured === false ? "API Key Required" : "RAG Online"}
            </span>
          </div>

          <a
            href="#concierge"
            aria-label="Launch Concierge"
            className="font-brand rounded-full bg-[#6366f1] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition-all duration-200 hover:bg-[#4f46e5] focus:ring-2 focus:ring-[#6366f1] focus:outline-none"
          >
            <span className="sm:hidden">Ask</span>
            <span className="hidden sm:inline">Launch Concierge</span>
          </a>
        </div>
      </div>
    </header>
  );
}
