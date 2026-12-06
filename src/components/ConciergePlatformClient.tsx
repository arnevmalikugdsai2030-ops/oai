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
  const [topK, setTopK] = useState<number>(5);
  const [threshold, setThreshold] = useState<number>(0.28);
  const [promptVersion, setPromptVersion] = useState<PromptVersion>("v3");

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0f172a] text-white">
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

        <footer className="border-t border-white/10 bg-[#0f172a] py-14 text-white">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-brand text-sm font-bold tracking-tight text-white">
                Hotel Aurelia Grand · Always-On Concierge
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                480 Aurelia Promenade · Cultural District · Dial 0 for 24/7
                Front Desk · Synthetic Hospitality Demo Corpus
              </p>
            </div>
            <div className="font-brand flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
              <span className="glass-soft rounded-full px-3 py-1">
                {chunkCount} Vectors
              </span>
              <span className="glass-soft rounded-full px-3 py-1">
                all-MiniLM-L6-v2
              </span>
              <span className="glass-soft rounded-full px-3 py-1">
                0.28 Relevance Gate
              </span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
