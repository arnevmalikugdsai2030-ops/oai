"use client";

import React, { useEffect, useState } from "react";

interface NavbarProps {
  geminiConfigured: boolean | null;
}

const NAV_ITEMS = [
  { id: "concierge", label: "Concierge", href: "#concierge" },
  { id: "architecture", label: "Architecture", href: "#architecture" },
  { id: "knowledge-base", label: "Knowledge Base", href: "#knowledge-base" },
  { id: "evaluation", label: "Evaluation", href: "#evaluation" },
];

export default function Navbar({ geminiConfigured }: NavbarProps) {
  const [activeNav, setActiveNav] = useState<string>("concierge");

  useEffect(() => {
    const onScroll = () => {
      const scrollPos = window.scrollY + 180;
      let current = "concierge";
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= scrollPos) {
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
    <header className="sticky top-0 z-50 border-b border-[#F5EDE2]/[0.14] bg-[#0B2030]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <a href="#" className="group flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] transition-colors duration-200 group-hover:border-[#C64A32]">
            <span className="font-desert-display text-base text-[#F5EDE2]">
              A
            </span>
          </div>

          <div className="flex flex-col">
            <span className="font-desert-display text-base text-[#F5EDE2] sm:text-lg">
              HOTEL <span className="desert-flourish text-[#E2705A]">Aurelia</span>{" "}
              GRAND
            </span>
            <span className="desert-mono mt-0.5 text-[#F5EDE2]/55">
              ALWAYS-ON CONCIERGE
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setActiveNav(item.id)}
                className={`desert-mono border-b-2 py-1 transition-colors duration-200 ${
                  isActive
                    ? "border-[#C64A32] text-[#F5EDE2]"
                    : "border-transparent text-[#F5EDE2]/55 hover:text-[#F5EDE2]"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-3 py-1.5 sm:flex">
            <span
              className={`h-2 w-2 rounded-full ${
                geminiConfigured === false ? "bg-[#F5EDE2]/45" : "bg-[#E2705A]"
              }`}
            />
            <span className="desert-mono text-[#F5EDE2]/75">
              {geminiConfigured === false ? "KEY NEEDED" : "RAG ONLINE"}
            </span>
          </div>

          <a
            href="#concierge"
            className="desert-mono rounded-[2px] bg-[#C64A32] px-4 py-2.5 text-[#F5EDE2] transition-colors duration-200 hover:bg-[#A83D28]"
          >
            ASK CONCIERGE
          </a>
        </div>
      </div>
    </header>
  );
}
