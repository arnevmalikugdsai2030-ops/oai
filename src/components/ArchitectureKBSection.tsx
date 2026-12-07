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
    title: "Hybrid Search",
    metric: "0.75 Dense + 0.25 BM25",
    detail:
      "Expands casual queries and blends exact cosine similarity with weighted keyword overlap across file, section, and content.",
    icon: Database,
  },
  {
    step: "05",
    title: "0.22 Gate + Gemini",
    metric: "Three-Layer Guardrail",
    detail:
      "Firewall blocks misuse immediately; Layer 1 filters sub-0.22 queries; Layer 2 cites [file, section] at temperature 0.1.",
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
    <div className="bg-[#F0E5D4] text-[#33291E]">
      {/* 5-Stage Pipeline Architecture (Light Ground: Sand #F0E5D4) */}
      <section
        id="architecture"
        className="scroll-mt-20 border-b border-[#33291E]/[0.16] bg-[#F0E5D4] py-14 md:py-20"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <FadeInUp className="mb-10 flex flex-col justify-between gap-6 border-b border-[#33291E]/[0.16] pb-8 md:flex-row md:items-end">
            <div>
              <span className="desert-mono text-[#C64A32]">
                VERCEL-NATIVE SERVERLESS RAG
              </span>
              <h2 className="font-desert-display mt-2 text-4xl text-[#33291E] sm:text-6xl">
                RETRIEVAL{" "}
                <span className="desert-flourish text-[#C64A32]">
                  Architecture
                </span>
              </h2>
            </div>
            <p className="font-desert-body max-w-md text-[15px] text-[#33291E]/75 sm:text-[16px]">
              Build-time ONNX embeddings paired with deterministic hybrid
              retrieval and zero Python cold-start overhead.
            </p>
          </FadeInUp>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <FadeInUp key={stage.step} delay={idx * 0.06}>
                  <div className="group flex h-full flex-col justify-between rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2] p-5 transition-colors duration-200 hover:border-[#C64A32]">
                    <div>
                      <div className="flex items-center justify-between border-b border-[#33291E]/[0.16] pb-3">
                        <span className="desert-mono text-[#C64A32]">
                          STAGE {stage.step}
                        </span>
                        <Icon className="h-4 w-4 text-[#33291E]/55 transition-colors group-hover:text-[#C64A32]" />
                      </div>
                      <h3 className="font-desert-display mt-4 text-xl text-[#33291E]">
                        {stage.title}
                      </h3>
                      <p className="desert-mono mt-2 text-[#C64A32]">
                        {stage.metric}
                      </p>
                      <p className="font-desert-body mt-3 text-[14px] leading-[1.6] text-[#33291E]/75">
                        {stage.detail}
                      </p>
                    </div>

                    <div className="desert-mono mt-6 flex items-center justify-between border-t border-[#33291E]/[0.16] pt-3 text-[#33291E]/58">
                      <span>{idx + 1} / 5</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#C64A32] transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </div>
                </FadeInUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* Knowledge Base Explorer (Alternating Light Surface: Warm Sand #E6D8C3) */}
      <section
        id="knowledge-base"
        className="scroll-mt-20 border-b border-[#33291E]/[0.16] bg-[#E6D8C3] py-14 md:py-20"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <FadeInUp className="mb-10 flex flex-col justify-between gap-6 border-b border-[#33291E]/[0.16] pb-8 lg:flex-row lg:items-end">
            <div>
              <span className="desert-mono text-[#C64A32]">
                SYNTHETIC PROPERTY CORPUS · HOTEL AURELIA GRAND
              </span>
              <h2 className="font-desert-display mt-2 text-4xl text-[#33291E] sm:text-6xl">
                PROPERTY{" "}
                <span className="desert-flourish text-[#C64A32]">Dossiers</span>
              </h2>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#33291E]/[0.16] rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2]">
              <div className="px-5 py-3.5">
                <span className="desert-mono block text-[#33291E]/58">
                  DOSSIERS
                </span>
                <span className="font-desert-display mt-1 block text-2xl text-[#33291E]">
                  {documents.length} FILES
                </span>
              </div>
              <div className="px-5 py-3.5">
                <span className="desert-mono block text-[#33291E]/58">
                  VECTORS
                </span>
                <span className="font-desert-display mt-1 block text-2xl text-[#C64A32]">
                  {chunkCount}
                </span>
              </div>
              <div className="px-5 py-3.5">
                <span className="desert-mono block text-[#33291E]/58">
                  AVG TOKENS
                </span>
                <span className="font-desert-display mt-1 block text-2xl text-[#33291E]">
                  {avgTokens}
                </span>
              </div>
            </div>
          </FadeInUp>

          {/* Interactive Knowledge Base Inspector */}
          <FadeInUp delay={0.08}>
            <div className="grid grid-cols-1 overflow-hidden rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2] lg:grid-cols-12">
              {/* Document Selector List */}
              <div className="border-b border-[#33291E]/[0.16] bg-[#F0E5D4] p-4 lg:col-span-5 lg:border-r lg:border-b-0">
                <div className="mb-3 flex items-center justify-between border-b border-[#33291E]/[0.16] px-1 pb-2.5">
                  <span className="desert-mono flex items-center gap-2 text-[#33291E]">
                    <BookOpen className="h-3.5 w-3.5 text-[#C64A32]" />
                    PROPERTY DOSSIERS
                  </span>
                  <span className="desert-mono text-[#33291E]/58">
                    SYNTHETIC
                  </span>
                </div>

                <div className="max-h-[420px] divide-y divide-[#33291E]/[0.12] overflow-y-auto pr-1">
                  {documents.map((doc) => {
                    const isActive = activeDoc?.file === doc.file;
                    return (
                      <button
                        key={doc.file}
                        type="button"
                        onClick={() => setSelectedFile(doc.file)}
                        className={`flex w-full items-center justify-between rounded-[2px] px-3.5 py-3 text-left transition-colors duration-200 ${
                          isActive
                            ? "bg-[#C64A32] text-[#F5EDE2]"
                            : "bg-transparent text-[#33291E] hover:bg-[#E6D8C3]"
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <p
                            className={`truncate text-xs font-medium tracking-wide uppercase ${
                              isActive ? "text-[#F5EDE2]" : "text-[#33291E]"
                            }`}
                          >
                            {doc.file}
                          </p>
                          <p
                            className={`font-desert-body mt-0.5 truncate text-xs ${
                              isActive
                                ? "text-[#F5EDE2]/80"
                                : "text-[#33291E]/60"
                            }`}
                          >
                            {doc.title.replace("Hotel Aurelia Grand — ", "")}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <span
                            className={`desert-mono block ${
                              isActive ? "text-[#F5EDE2]" : "text-[#C64A32]"
                            }`}
                          >
                            {doc.chunkCount} CH
                          </span>
                          <span
                            className={`desert-mono block ${
                              isActive
                                ? "text-[#F5EDE2]/75"
                                : "text-[#33291E]/58"
                            }`}
                          >
                            {doc.totalTokens} TOK
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Document Preview Pane */}
              <div className="flex flex-col justify-between bg-[#F5EDE2] p-5 sm:p-7 lg:col-span-7">
                {activeDoc ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeDoc.file}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="flex h-full flex-col justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#33291E]/[0.16] pb-4">
                          <div>
                            <span className="desert-mono text-[#C64A32]">
                              {activeDoc.documentId} · {activeDoc.sectionCount}{" "}
                              SECTIONS
                            </span>
                            <h3 className="font-desert-display mt-1.5 text-2xl text-[#33291E]">
                              {activeDoc.title}
                            </h3>
                          </div>
                          <span className="desert-mono rounded-[2px] border border-[#33291E]/[0.16] bg-[#F0E5D4] px-3 py-1.5 text-[#33291E]">
                            {activeDoc.file}
                          </span>
                        </div>

                        <pre className="mt-5 max-h-[310px] overflow-y-auto rounded-[2px] border border-[#33291E]/[0.16] bg-[#F0E5D4] p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#33291E]">
                          {activeDoc.preview}
                          {activeDoc.preview.length >= 1400 ? "\n\n..." : ""}
                        </pre>
                      </div>

                      <div className="desert-mono mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#33291E]/[0.16] pt-4 text-[#33291E]/58">
                        <span className="inline-flex items-center gap-1.5">
                          <Filter className="h-3.5 w-3.5 text-[#C64A32]" />
                          EMBEDDINGS: {modelName} ({dimension}-DIM)
                        </span>
                        <span>CLASSIFICATION: SYNTHETIC DEMO CORPUS</span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="py-12 text-center text-sm text-[#33291E]/60">
                    Loading property knowledge base...
                  </div>
                )}
              </div>
            </div>
          </FadeInUp>

          {/* Warm Desert Photographic Showcase */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GALLERY_IMAGES.map((img, idx) => (
              <FadeInUp key={img.title} delay={idx * 0.06}>
                <div className="group overflow-hidden rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2] p-2 transition-colors duration-200 hover:border-[#C64A32]">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-[#33291E]/[0.16]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.title}
                      className="desert-photo h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="px-2 pt-3 pb-1.5">
                    <p className="font-desert-display text-lg text-[#33291E]">
                      {img.title}
                    </p>
                    <p className="font-desert-body mt-1 text-[13px] text-[#33291E]/65">
                      {img.subtitle}
                    </p>
                  </div>
                </div>
              </FadeInUp>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
