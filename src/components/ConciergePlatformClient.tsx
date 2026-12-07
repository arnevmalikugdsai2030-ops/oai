"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import Navbar from "./Navbar";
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
  const topK = 5;
  const threshold = 0.28;
  const promptVersion: PromptVersion = "v3";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0E2A24] text-white">
        <Navbar geminiConfigured={geminiConfigured} />
        <main>
          <ConciergeStudio
            geminiConfigured={geminiConfigured}
            topK={topK}
            threshold={threshold}
            promptVersion={promptVersion}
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

        <footer className="border-t border-white/10 bg-[#0E2A24] py-14 text-white">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-editorial text-lg font-semibold text-[#F2F1EC]">
                Hotel Aurelia Grand
              </p>
              <p className="mt-1.5 max-w-md text-sm text-slate-400">
                480 Aurelia Promenade, Cultural District. The front desk is
                staffed around the clock: dial 0. The hotel and its guides are a
                made-up dataset for this course project.
              </p>
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              {chunkCount} passages, all-MiniLM-L6-v2 search, relevance gate {threshold.toFixed(2)}
            </p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
