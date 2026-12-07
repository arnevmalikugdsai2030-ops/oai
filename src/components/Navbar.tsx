"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface NavbarProps {
  geminiConfigured: boolean | null;
}

const NAV_ITEMS = [
  { id: "concierge", label: "Ask", href: "#concierge" },
  { id: "architecture", label: "How it works", href: "#architecture" },
  { id: "knowledge-base", label: "Guides", href: "#knowledge-base" },
  { id: "evaluation", label: "Test results", href: "#evaluation" },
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
          ? "border-b border-white/10 bg-[#0E2A24]/90 py-3.5 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent py-5"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
        <a href="#" className="group flex items-center gap-3.5">
          {/* Minimal geometric hotel emblem with 180-degree rotation on hover */}
          <div className="glass-soft flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-300 group-hover:border-[#C9A45C]/60">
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
                stroke="#C9A45C"
                strokeWidth="1.5"
              />
              <circle cx="12" cy="12" r="1.25" fill="currentColor" />
            </svg>
          </div>

          <div className="flex flex-col">
            <span className="font-editorial text-lg font-semibold text-[#F2F1EC]">
              Hotel Aurelia Grand
            </span>
            <span className="mt-0.5 hidden text-xs text-slate-400 sm:block">
              Concierge, open all night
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
                className={`font-brand relative rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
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
                    className="absolute inset-0 -z-10 rounded-full border border-[#C9A45C]/45 bg-[#C9A45C]/20"
                  />
                )}
                {item.label}
              </a>
            );
          })}
        </nav>

        <a
          href="#concierge"
          className="inline-flex items-center gap-2 rounded-full border border-[#C9A45C]/50 px-3.5 py-1.5 text-sm font-medium whitespace-nowrap text-[#E8D2A0] transition-colors hover:bg-[#C9A45C]/15"
          title={geminiConfigured === false ? "Answers are off: GEMINI_API_KEY is missing" : undefined}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${geminiConfigured === false ? "bg-amber-400" : "bg-emerald-400"}`}
            aria-hidden="true"
          />
          Front desk: dial 0
        </a>
      </div>
    </header>
  );
}
