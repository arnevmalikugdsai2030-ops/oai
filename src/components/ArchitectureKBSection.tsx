"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  ChevronRight,
  Cpu,
  Database,
  FileText,
  Filter,
  Scissors,
  ShieldCheck,
} from "lucide-react";
import type { KnowledgeDocumentMeta } from "@/lib/types";
import { FadeInUp } from "./MotionPrimitives";

export interface KBDocWithPreview extends KnowledgeDocumentMeta {
  preview: string;
}

interface ArchitectureKBSectionProps {
  documents: KBDocWithPreview[];
  chunkCount: number;
  avgTokens: number;
  modelName: string;
  dimension: number;
}

const PIPELINE_STAGES = [
  {
    step: "01",
    title: "Ingest & Clean",
    metric: "10 Markdown Dossiers",
    detail:
      "Strips frontmatter & excess whitespace, standardizes 12h/24h timestamps and currency strings before indexing.",
    icon: FileText,
  },
  {
    step: "02",
    title: "Chunk 220 / 40",
    metric: "Strict < 256 Tokens",
    detail:
      "Splits at Markdown headings first, then packages ~220-token overlapping windows (40-token overlap) with zero truncation.",
    icon: Scissors,
  },
  {
    step: "03",
    title: "Embed MiniLM-L6-v2",
    metric: "384-Dim Unit Vectors",
    detail:
      "Generates L2-normalized dense representations in pure JS/ONNX via @huggingface/transformers into vector_index.json.",
    icon: Cpu,
  },
  {
    step: "04",
    title: "Hybrid Cosine Search",
    metric: "IndexFlatIP + Stemming",
    detail:
      "Normalizes shorthand, typos, and synonyms across all 10 dossiers and computes exact inner product across all unit vectors.",
    icon: Database,
  },
  {
    step: "05",
    title: "0.28 Gate + Gemini",
    metric: "Two-Layer Grounding",
    detail:
      "Layer 1 declines sub-0.28 queries immediately; Layer 2 synthesizes at temperature 0.1 with [file, section] citations.",
    icon: ShieldCheck,
  },
];

const GALLERY_IMAGES = [
  {
    title: "The Grand Portico",
    subtitle: "480 Aurelia Promenade · 24/7 Valet & Bell Desk",
    url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Floor 5 Infinity Terrace",
    subtitle: "Heated 29°C Saltwater Pool · 6:00 AM – 10:00 PM",
    url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Aurelia Club & Suites",
    subtitle: "184 Acoustic Sanctuaries · 120V Universal + 65W USB-C",
    url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "L'Orangerie & Veranda",
    subtitle: "Coastal Fine Dining & Daily Artisanal Breakfast",
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
  },
];

export default function ArchitectureKBSection({
  documents,
  chunkCount,
  avgTokens,
  modelName,
  dimension,
}: ArchitectureKBSectionProps) {
  const [selectedFile, setSelectedFile] = useState<string>(
    documents[0]?.file ?? "01_guest_handbook_faq.md"
  );

  const activeDoc =
    documents.find((d) => d.file === selectedFile) ?? documents[0];

  return (
    <div className="relative bg-[#f1f5f9] text-[#0f172a]">
      {/* Smooth 120px Atmospheric Bridge: Dark (#0f172a) -> Soft Slate (#f1f5f9) */}
      <div
        className="relative z-10 flex h-[120px] items-center justify-center px-6"
        style={{
          background: "linear-gradient(to bottom, #0f172a 0%, #f1f5f9 100%)",
        }}
      >
        <FadeInUp className="glass-strong mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-6 rounded-2xl px-6 py-3.5 text-center shadow-lg sm:gap-10">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#6366f1]" />
            <span className="font-brand text-xs font-semibold text-white">
              {documents.length} Property Dossiers
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-300" />
            <span className="font-brand text-xs font-semibold text-white">
              {chunkCount} L2-Normalized Vectors
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="font-brand text-xs font-semibold text-white">
              {avgTokens} Avg Tokens / Chunk
            </span>
          </div>
        </FadeInUp>
      </div>

      {/* 5-Stage Pipeline Architecture (Soft Slate Off-White #f1f5f9) */}
      <section
        id="architecture"
        className="relative scroll-mt-24 bg-[#f1f5f9] pt-16 pb-20 sm:pt-20 sm:pb-24"
      >
        <div className="grid-overlay-light pointer-events-none absolute inset-0 z-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <FadeInUp className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="eyebrow-display text-[#6366f1]">
                Vercel-Native Serverless RAG
              </span>
              <h2 className="font-editorial mt-3 text-4xl font-semibold text-[#0f172a] sm:text-5xl">
                Architecture & Pipeline
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-[#475569]">
              Engineered without Python or PyTorch cold-start overhead.
              Build-time ONNX embeddings paired with deterministic exact
              inner-product retrieval.
            </p>
          </FadeInUp>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-5">
            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <FadeInUp key={stage.step} delay={idx * 0.08}>
                  <div className="group flex h-full flex-col justify-between rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#6366f1]/50 hover:shadow-md hover:shadow-[#6366f1]/10">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-brand text-xs font-bold tracking-wider text-[#6366f1]">
                          {stage.step}
                        </span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#cbd5e1] bg-[#f1f5f9] text-[#0f172a] transition-colors group-hover:border-[#6366f1]/40 group-hover:bg-[#6366f1]/10 group-hover:text-[#6366f1]">
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <h3 className="font-editorial mt-5 text-lg font-semibold text-[#0f172a]">
                        {stage.title}
                      </h3>
                      <p className="font-brand mt-1 text-xs font-medium text-[#6366f1]">
                        {stage.metric}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                        {stage.detail}
                      </p>
                    </div>

                    <div className="font-brand mt-6 flex items-center justify-between border-t border-[#cbd5e1] pt-3 text-[11px] font-semibold tracking-wide text-[#475569] uppercase">
                      <span>Stage {idx + 1} / 5</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#64748b] transition-transform group-hover:translate-x-1 group-hover:text-[#6366f1]" />
                    </div>
                  </div>
                </FadeInUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* Knowledge Base Explorer (Soft Slate Off-White #f1f5f9) */}
      <section
        id="knowledge-base"
        className="relative scroll-mt-24 border-t border-[#cbd5e1]/70 bg-[#f1f5f9] py-20 sm:py-24"
      >
        <div className="grid-overlay-light pointer-events-none absolute inset-0 z-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <FadeInUp className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="eyebrow-display text-[#6366f1]">
                Synthetic Property Corpus · Hotel Aurelia Grand
              </span>
              <h2 className="font-editorial mt-3 text-4xl font-semibold text-[#0f172a] sm:text-5xl">
                Knowledge Base Explorer
              </h2>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] px-5 py-3 shadow-xs">
                <span className="eyebrow-display block text-[#475569]">
                  Documents
                </span>
                <span className="font-brand mt-1 block text-xl font-bold text-[#0f172a]">
                  {documents.length} Files
                </span>
              </div>
              <div className="rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] px-5 py-3 shadow-xs">
                <span className="eyebrow-display block text-[#475569]">
                  Indexed Chunks
                </span>
                <span className="font-brand mt-1 block text-xl font-bold text-[#6366f1]">
                  {chunkCount} Vectors
                </span>
              </div>
              <div className="rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] px-5 py-3 shadow-xs">
                <span className="eyebrow-display block text-[#475569]">
                  Avg Chunk Size
                </span>
                <span className="font-brand mt-1 block text-xl font-bold text-[#0f172a]">
                  {avgTokens} Tokens
                </span>
              </div>
            </div>
          </FadeInUp>

          {/* Interactive Knowledge Base Inspector */}
          <FadeInUp delay={0.08}>
            <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#cbd5e1] bg-[#f8fafc] shadow-sm lg:grid-cols-12">
              {/* Document List */}
              <div className="border-b border-[#cbd5e1] bg-[#f1f5f9]/70 p-4 lg:col-span-5 lg:border-r lg:border-b-0">
                <div className="mb-3 flex items-center justify-between px-2 pt-1">
                  <span className="eyebrow-display flex items-center gap-2 text-[#475569]">
                    <BookOpen className="h-3.5 w-3.5 text-[#6366f1]" />
                    Property Dossiers
                  </span>
                  <span className="font-brand rounded-full border border-[#cbd5e1] bg-[#f8fafc] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#475569] uppercase">
                    Synthetic Data
                  </span>
                </div>

                <div className="max-h-[430px] space-y-1.5 overflow-y-auto pr-1">
                  {documents.map((doc) => {
                    const isActive = activeDoc?.file === doc.file;
                    return (
                      <button
                        key={doc.file}
                        type="button"
                        onClick={() => setSelectedFile(doc.file)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all duration-300 ${
                          isActive
                            ? "border-[#6366f1] bg-[#6366f1]/10 text-[#0f172a] shadow-xs"
                            : "border-transparent bg-transparent text-[#475569] hover:-translate-y-0.5 hover:border-[#cbd5e1] hover:bg-[#f8fafc] hover:text-[#0f172a]"
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <p className="font-brand truncate text-xs font-semibold text-[#0f172a]">
                            {doc.file}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#475569]">
                            {doc.title.replace("Hotel Aurelia Grand — ", "")}
                          </p>
                        </div>
                        <div className="font-brand shrink-0 text-right">
                          <span className="block text-xs font-bold text-[#6366f1]">
                            {doc.chunkCount} ch
                          </span>
                          <span className="block text-[10px] text-[#475569]">
                            {doc.totalTokens} tok
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Document Preview Pane */}
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
                {activeDoc ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeDoc.file}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      className="flex h-full flex-col justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cbd5e1] pb-4">
                          <div>
                            <span className="eyebrow-display text-[#6366f1]">
                              {activeDoc.documentId} · {activeDoc.sectionCount}{" "}
                              Sections
                            </span>
                            <h3 className="font-editorial mt-1 text-xl font-semibold text-[#0f172a]">
                              {activeDoc.title}
                            </h3>
                          </div>
                          <span className="font-brand rounded-full border border-[#cbd5e1] bg-[#f1f5f9] px-3 py-1 text-xs font-medium text-[#475569]">
                            {activeDoc.file}
                          </span>
                        </div>

                        <pre className="mt-5 max-h-[320px] overflow-y-auto rounded-2xl border border-[#cbd5e1] bg-[#f1f5f9] p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#334155]">
                          {activeDoc.preview}
                          {activeDoc.preview.length >= 1400 ? "\n\n..." : ""}
                        </pre>
                      </div>

                      <div className="font-brand mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#cbd5e1] pt-4 text-xs text-[#475569]">
                        <span className="inline-flex items-center gap-1.5">
                          <Filter className="h-3.5 w-3.5 text-[#6366f1]" />
                          Embeddings:{" "}
                          <strong className="text-[#0f172a]">
                            {modelName}
                          </strong>{" "}
                          ({dimension}-dim)
                        </span>
                        <span>
                          Classification:{" "}
                          <strong className="text-[#0f172a]">
                            Synthetic Demo Corpus
                          </strong>
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="py-12 text-center text-sm text-[#475569]">
                    Loading property knowledge base...
                  </div>
                )}
              </div>
            </div>
          </FadeInUp>

          {/* Hospitality Photography Grid */}
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {GALLERY_IMAGES.map((img, idx) => (
              <FadeInUp key={img.title} delay={idx * 0.08}>
                <div className="group overflow-hidden rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#6366f1]/45 hover:shadow-md hover:shadow-[#6366f1]/10">
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4">
                    <p className="font-editorial text-base font-semibold text-[#0f172a]">
                      {img.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                      {img.subtitle}
                    </p>
                  </div>
                </div>
              </FadeInUp>
            ))}
          </div>
        </div>
      </section>

      {/* Smooth 120px Atmospheric Bridge: Soft Slate (#f1f5f9) -> Dark (#0f172a) */}
      <div
        className="relative z-10 flex h-[120px] items-center justify-center px-6"
        style={{
          background: "linear-gradient(to bottom, #f1f5f9 0%, #0f172a 100%)",
        }}
      >
        <FadeInUp className="glass-strong mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-6 rounded-2xl px-6 py-3.5 text-center shadow-lg sm:gap-10">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="font-brand text-xs font-semibold text-white">
              15 Direct Fact · 5 Two-Part
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#6366f1]" />
            <span className="font-brand text-xs font-semibold text-white">
              5 Paraphrase / Typo
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            <span className="font-brand text-xs font-semibold text-white">
              5 Out-of-Scope Gate Tests
            </span>
          </div>
        </FadeInUp>
      </div>
    </div>
  );
}
