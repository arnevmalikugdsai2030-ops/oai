"use client";

import React, { useState } from "react";
import { MotionConfig } from "framer-motion";
import Navbar from "./Navbar";
import HeroSection from "./HeroSection";
import ConciergeStudio from "./ConciergeStudio";
import ArchitectureKBSection, {
  type KBDocWithPreview,
} from "./ArchitectureKBSection";
import EvaluationSuite from "./EvaluationSuite";
import type { EvalQuery, PromptVersion } from "@/lib/types";

interface ConciergePlatformClientProps {
  geminiConfigured: boolean;
  documents: KBDocWithPreview[];
  chunkCount: number;
  avgTokens: number;
  modelName: string;
  dimension: number;
  evalQueries: EvalQuery[];
}

export default function ConciergePlatformClient({
  geminiConfigured,
  documents,
  chunkCount,
  avgTokens,
  modelName,
  dimension,
  evalQueries,
}: ConciergePlatformClientProps) {
  const [topK, setTopK] = useState(6);
  const [threshold, setThreshold] = useState(0.22);
  const [promptVersion, setPromptVersion] = useState<PromptVersion>("v3");

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0B2030] text-[#F5EDE2]">
        <Navbar geminiConfigured={geminiConfigured} />
        <main>
          <HeroSection />
          <ConciergeStudio
            geminiConfigured={geminiConfigured}
            topK={topK}
            setTopK={setTopK}
            threshold={threshold}
            setThreshold={setThreshold}
            promptVersion={promptVersion}
            setPromptVersion={setPromptVersion}
          />
          <ArchitectureKBSection
            documents={documents}
            chunkCount={chunkCount}
            avgTokens={avgTokens}
            modelName={modelName}
            dimension={dimension}
          />
          <EvaluationSuite
            initialQueries={evalQueries}
            topK={topK}
            threshold={threshold}
            promptVersion={promptVersion}
            geminiConfigured={geminiConfigured}
          />
        </main>

        <footer className="border-t border-[#F5EDE2]/[0.14] bg-[#0B2030] py-12 text-[#F5EDE2]">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
            <div>
              <p className="font-desert-display text-lg text-[#F5EDE2]">
                HOTEL{" "}
                <span className="desert-flourish text-[#E2705A]">Aurelia</span>{" "}
                GRAND · ALWAYS-ON CONCIERGE
              </p>
              <p className="font-desert-body mt-1.5 text-[14px] text-[#F5EDE2]/55">
                480 Aurelia Promenade · Cultural District · Dial 0 for 24/7
                Front Desk · Synthetic Hospitality Demo Corpus
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-3 py-1.5 text-[#F5EDE2]">
                {chunkCount} VECTORS
              </span>
              <span className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-3 py-1.5 text-[#F5EDE2]/70">
                all-MiniLM-L6-v2
              </span>
              <span className="desert-mono rounded-[2px] bg-[#C64A32] px-3 py-1.5 text-[#F5EDE2]">
                0.22 HYBRID GATE
              </span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
