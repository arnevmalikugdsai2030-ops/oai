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

// The KB files only use **bold** and `code` inline.
function renderInline(text: string): React.ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter(Boolean)
    .map((part, i) =>
      part.startsWith("**") ? (
        <strong key={i} className="font-semibold text-[#0E2A24]">
          {part.slice(2, -2)}
        </strong>
      ) : part.startsWith("`") ? (
        <code key={i} className="rounded bg-[#D9E3DD] px-1 py-0.5 font-mono text-[0.85em]">
          {part.slice(1, -1)}
        </code>
      ) : (
        part
      )
    );
}

// shortcut: handles the KB's own subset (front-matter, #/##/###, "- " bullets, paragraphs).
// Swap for react-markdown if the KB ever uses tables or links.
function MarkdownPreview({ source }: { source: string }) {
  const body = source.replace(/^---[\s\S]*?---\s*/, "");
  const blocks: React.ReactNode[] = [];
  body.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("# ")) return; // title is already shown above
    if (line.startsWith("## "))
      blocks.push(
        <h4 key={i} className="font-editorial mt-4 text-base font-semibold text-[#0E2A24] first:mt-0">
          {line.slice(3)}
        </h4>
      );
    else if (line.startsWith("### "))
      blocks.push(
        <h5 key={i} className="font-brand mt-3 text-xs font-semibold text-[#7A5C22]">
          {line.slice(4)}
        </h5>
      );
    else if (line.startsWith("- "))
      blocks.push(
        <p key={i} className="mt-1.5 flex gap-2 text-sm leading-relaxed text-[#34463F]">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#C9A45C]" />
          <span>{renderInline(line.slice(2))}</span>
        </p>
      );
    else
      blocks.push(
        <p key={i} className="mt-2 text-sm leading-relaxed text-[#34463F]">
          {renderInline(line)}
        </p>
      );
  });
  return <div>{blocks}</div>;
}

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
    <div className="bg-[#0E2A24] px-2 sm:px-3">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#E8EFEA] text-[#0E2A24] sm:rounded-[2.5rem]">
      {/* 5-Stage Pipeline Architecture (Soft Slate Off-White #E8EFEA) */}
      <section
        id="architecture"
        className="relative scroll-mt-24 bg-[#E8EFEA] pt-16 pb-20 sm:pt-24 sm:pb-24"
      >
        <div className="grid-overlay-light pointer-events-none absolute inset-0 z-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <FadeInUp className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="font-editorial text-4xl font-semibold text-[#0E2A24] sm:text-5xl">
                How it works
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-[#4E6259]">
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
                  <div className="group flex h-full flex-col justify-between rounded-2xl border border-[#C6D3CC] bg-[#F4F7F4] p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#C9A45C]/50 hover:shadow-md hover:shadow-[#C9A45C]/10">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-brand text-xs font-bold tracking-wider text-[#7A5C22]">
                          {stage.step}
                        </span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C6D3CC] bg-[#E8EFEA] text-[#0E2A24] transition-colors group-hover:border-[#C9A45C]/40 group-hover:bg-[#C9A45C]/10 group-hover:text-[#7A5C22]">
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <h3 className="font-editorial mt-5 text-lg font-semibold text-[#0E2A24]">
                        {stage.title}
                      </h3>
                      <p className="font-brand mt-1 text-xs font-medium text-[#7A5C22]">
                        {stage.metric}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#4E6259]">
                        {stage.detail}
                      </p>
                    </div>

                    <div className="font-brand mt-6 flex items-center justify-between border-t border-[#C6D3CC] pt-3 text-[11px] font-semibold text-[#4E6259]">
                      <span>Stage {idx + 1} / 5</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#6E847A] transition-transform group-hover:translate-x-1 group-hover:text-[#7A5C22]" />
                    </div>
                  </div>
                </FadeInUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* Knowledge Base Explorer (Soft Slate Off-White #E8EFEA) */}
      <section
        id="knowledge-base"
        className="relative scroll-mt-24 border-t border-[#C6D3CC]/70 bg-[#E8EFEA] py-20 sm:py-24"
      >
        <div className="grid-overlay-light pointer-events-none absolute inset-0 z-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <FadeInUp className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="font-editorial text-4xl font-semibold text-[#0E2A24] sm:text-5xl">
                The hotel guides
              </h2>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border border-[#C6D3CC] bg-[#F4F7F4] px-5 py-3 shadow-xs">
                <span className="eyebrow-display block text-[#4E6259]">
                  Documents
                </span>
                <span className="font-brand mt-1 block text-xl font-bold text-[#0E2A24]">
                  {documents.length} Files
                </span>
              </div>
              <div className="rounded-2xl border border-[#C6D3CC] bg-[#F4F7F4] px-5 py-3 shadow-xs">
                <span className="eyebrow-display block text-[#4E6259]">
                  Indexed Chunks
                </span>
                <span className="font-brand mt-1 block text-xl font-bold text-[#7A5C22]">
                  {chunkCount} Vectors
                </span>
              </div>
              <div className="rounded-2xl border border-[#C6D3CC] bg-[#F4F7F4] px-5 py-3 shadow-xs">
                <span className="eyebrow-display block text-[#4E6259]">
                  Avg Chunk Size
                </span>
                <span className="font-brand mt-1 block text-xl font-bold text-[#0E2A24]">
                  {avgTokens} Tokens
                </span>
              </div>
            </div>
          </FadeInUp>

          {/* Interactive Knowledge Base Inspector */}
          <FadeInUp delay={0.08}>
            <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#C6D3CC] bg-[#F4F7F4] shadow-sm lg:grid-cols-12">
              {/* Document List */}
              <div className="border-b border-[#C6D3CC] bg-[#E8EFEA]/70 p-4 lg:col-span-5 lg:border-r lg:border-b-0">
                <div className="mb-3 flex items-center justify-between px-2 pt-1">
                  <span className="eyebrow-display flex items-center gap-2 text-[#4E6259]">
                    <BookOpen className="h-3.5 w-3.5 text-[#7A5C22]" />
                    Property Dossiers
                  </span>
                  <span className="font-brand rounded-full border border-[#C6D3CC] bg-[#F4F7F4] px-2.5 py-0.5 text-[10px] font-semibold text-[#4E6259]">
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
                            ? "border-[#C9A45C] bg-[#C9A45C]/10 text-[#0E2A24] shadow-xs"
                            : "border-transparent bg-transparent text-[#4E6259] hover:-translate-y-0.5 hover:border-[#C6D3CC] hover:bg-[#F4F7F4] hover:text-[#0E2A24]"
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <p className="font-brand truncate text-xs font-semibold text-[#0E2A24]">
                            {doc.file}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#4E6259]">
                            {doc.title.replace("Hotel Aurelia Grand — ", "")}
                          </p>
                        </div>
                        <div className="font-brand shrink-0 text-right">
                          <span className="block text-xs font-bold text-[#7A5C22]">
                            {doc.chunkCount} ch
                          </span>
                          <span className="block text-[10px] text-[#4E6259]">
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
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C6D3CC] pb-4">
                          <div>
                            <span className="eyebrow-display text-[#7A5C22]">
                              {activeDoc.documentId} · {activeDoc.sectionCount}{" "}
                              Sections
                            </span>
                            <h3 className="font-editorial mt-1 text-xl font-semibold text-[#0E2A24]">
                              {activeDoc.title}
                            </h3>
                          </div>
                          <span className="font-brand rounded-full border border-[#C6D3CC] bg-[#E8EFEA] px-3 py-1 text-xs font-medium text-[#4E6259]">
                            {activeDoc.file}
                          </span>
                        </div>

                        <div className="mt-5 max-h-[340px] overflow-y-auto rounded-2xl border border-[#C6D3CC] bg-white/70 p-5 sm:p-6">
                          <MarkdownPreview source={activeDoc.preview} />
                          {activeDoc.preview.length >= 1400 && (
                            <p className="mt-3 text-xs text-[#6E847A] italic">
                              Preview shows the first part of the document.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="font-brand mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#C6D3CC] pt-4 text-xs text-[#4E6259]">
                        <span>
                          <Filter className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-[#7A5C22]" />
                          Embeddings:{" "}
                          <strong className="text-[#0E2A24]">
                            {modelName}
                          </strong>{" "}
                          ({dimension}-dim)
                        </span>
                        <span>
                          Classification:{" "}
                          <strong className="text-[#0E2A24]">
                            Synthetic Demo Corpus
                          </strong>
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="py-12 text-center text-sm text-[#4E6259]">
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
                <div className="group overflow-hidden rounded-2xl border border-[#C6D3CC] bg-[#F4F7F4] shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#C9A45C]/45 hover:shadow-md hover:shadow-[#C9A45C]/10">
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
                    <p className="font-editorial text-base font-semibold text-[#0E2A24]">
                      {img.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#4E6259]">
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
    </div>
  );
}
