"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { KnowledgeDocumentMeta } from "@/lib/types";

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

// A real sequence (what happens to one question), so the numbering carries meaning.
const PIPELINE_STEPS: Array<{
  title: string;
  body: string;
  tech: string | ((model: string, dim: number) => string);
}> = [
  {
    title: "The guides are prepared",
    body: "Ten hotel guides are cleaned up and cut into short passages at their headings, so each passage covers one topic.",
    tech: "Markdown, about 220 tokens per passage with a 40-token overlap",
  },
  {
    title: "Each passage gets a fingerprint",
    body: "A small language model turns every passage into a list of numbers that captures its meaning. This happens once, before anyone asks anything.",
    tech: (model, dim) => `${model}, ${dim} numbers per passage, run in JavaScript at build time`,
  },
  {
    title: "Your question is checked",
    body: "Requests that have nothing to do with the hotel, or that try to give the concierge new instructions, are stopped here.",
    tech: "Scope check before search",
  },
  {
    title: "The closest passages are found",
    body: "Shorthand and typos are tidied up, then your question is compared with every passage and the five closest are kept.",
    tech: "Exact cosine similarity, top 5",
  },
  {
    title: "Answer, or pass you to the desk",
    body: "If even the best passage is a weak match, no answer is written and you're asked to dial 0. Otherwise Gemini writes a short answer from those passages only, and says which guide it used.",
    tech: "Relevance gate 0.28, then Gemini at temperature 0.1",
  },
];

const GALLERY_IMAGES = [
  {
    title: "The portico",
    caption: "Valet and bell desk, open all night.",
    url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Fifth-floor terrace pool",
    caption: "Heated saltwater, 6 AM to 10 PM.",
    url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Rooms and suites",
    caption: "184 rooms, with US and USB-C sockets.",
    url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "L'Orangerie and the Veranda",
    caption: "Dinner, and breakfast every morning.",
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
      <div className="overflow-hidden rounded-[1.75rem] bg-[#E8EFEA] text-[#0E2A24] sm:rounded-[2.5rem]">
        {/* How it works: one question's path, as a numbered sequence */}
        <section id="architecture" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className="font-editorial text-4xl font-semibold sm:text-5xl">
                How it works
              </h2>
              <p className="mt-5 max-w-sm text-[1.0625rem] leading-relaxed text-[#4E6259]">
                What happens between asking a question and getting an answer.
                The concierge can only answer from the hotel&apos;s guides, and
                says so when they don&apos;t cover something.
              </p>
            </div>

            <ol className="relative">
              {PIPELINE_STEPS.map((step, i) => (
                <li
                  key={step.title}
                  className="relative grid grid-cols-[3rem_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0 sm:grid-cols-[4rem_minmax(0,1fr)]"
                >
                  {/* the thread linking one step to the next */}
                  {i < PIPELINE_STEPS.length - 1 && (
                    <span
                      className="absolute top-14 bottom-2 left-6 w-px bg-[#C6D3CC] sm:left-8"
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-editorial flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A45C] bg-[#F4F7F4] text-2xl font-semibold text-[#7A5C22] sm:h-16 sm:w-16 sm:text-3xl">
                    {i + 1}
                  </span>
                  <div className="pt-1.5 sm:pt-3">
                    <h3 className="font-editorial text-2xl font-semibold">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-xl leading-relaxed text-[#34463F]">
                      {step.body}
                    </p>
                    <p className="mt-2 text-sm text-[#6E847A]">
                      {typeof step.tech === "function"
                        ? step.tech(modelName, dimension)
                        : step.tech}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The hotel guides: the documents the concierge reads from */}
        <section
          id="knowledge-base"
          className="scroll-mt-24 border-t border-[#C6D3CC] py-20 sm:py-28"
        >
          <div className="mx-auto max-w-7xl px-6">
            <h2 className="font-editorial text-4xl font-semibold sm:text-5xl">
              The hotel guides
            </h2>
            <p className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-[#4E6259]">
              Everything the concierge knows is in these {documents.length}{" "}
              guides, split into {chunkCount} passages of about {avgTokens}{" "}
              tokens each. Pick one to read it. The hotel is made up for this
              project.
            </p>

            <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
              <ul className="max-h-[560px] overflow-y-auto border-t border-[#C6D3CC] lg:max-h-[620px]">
                {documents.map((doc, i) => {
                  const isActive = activeDoc?.file === doc.file;
                  return (
                    <li key={doc.file}>
                      <button
                        type="button"
                        onClick={() => setSelectedFile(doc.file)}
                        aria-current={isActive ? "true" : undefined}
                        className={`flex w-full items-baseline gap-4 border-b border-[#C6D3CC] px-2 py-3.5 text-left transition-colors ${
                          isActive ? "bg-[#F4F7F4]" : "hover:bg-[#F4F7F4]/60"
                        }`}
                      >
                        <span
                          className={`font-editorial w-6 shrink-0 text-lg tabular-nums ${
                            isActive ? "text-[#7A5C22]" : "text-[#6E847A]"
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block truncate font-medium ${
                              isActive ? "text-[#0E2A24]" : "text-[#34463F]"
                            }`}
                          >
                            {doc.title.replace("Hotel Aurelia Grand — ", "")}
                          </span>
                          <span className="block truncate text-xs text-[#6E847A]">
                            {doc.file}
                          </span>
                        </span>
                        <span className="hidden shrink-0 text-xs text-[#6E847A] tabular-nums sm:inline">
                          {doc.chunkCount} passages
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* The open guide, set like a printed page */}
              <article className="rounded-2xl bg-[#FBFCFA] p-6 shadow-[0_1px_0_#C6D3CC,0_18px_40px_-28px_rgba(14,42,36,0.45)] sm:p-10">
                {activeDoc ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeDoc.file}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <p className="text-xs text-[#6E847A]">
                        {activeDoc.file}, {activeDoc.sectionCount} sections
                      </p>
                      <h3 className="font-editorial mt-2 text-3xl font-semibold">
                        {activeDoc.title.replace("Hotel Aurelia Grand — ", "")}
                      </h3>
                      <div className="mt-6 max-h-[420px] overflow-y-auto border-t border-[#D9E3DD] pt-4 pr-2">
                        <MarkdownPreview source={activeDoc.preview} />
                        {activeDoc.preview.length >= 1400 && (
                          <p className="mt-4 text-xs text-[#6E847A]">
                            Showing the start of the guide.
                          </p>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <p className="py-12 text-center text-sm text-[#4E6259]">
                    Loading the guides…
                  </p>
                )}
              </article>
            </div>

            <div className="mt-16 grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
              {GALLERY_IMAGES.map((img) => (
                <figure key={img.title}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.title}
                    loading="lazy"
                    className="aspect-[4/5] w-full rounded-xl object-cover"
                  />
                  <figcaption className="mt-3">
                    <span className="font-editorial block text-lg font-semibold">
                      {img.title}
                    </span>
                    <span className="block text-sm text-[#4E6259]">
                      {img.caption}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
