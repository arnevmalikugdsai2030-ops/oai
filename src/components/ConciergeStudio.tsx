"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PROMPT_VERSIONS } from "@/lib/prompts";
import type { ChatResponsePayload, PromptVersion } from "@/lib/types";
import { FadeInUp } from "./MotionPrimitives";

interface ConciergeStudioProps {
  geminiConfigured: boolean | null;
  topK: number;
  setTopK: (v: number) => void;
  threshold: number;
  setThreshold: (v: number) => void;
  promptVersion: PromptVersion;
  setPromptVersion: (v: PromptVersion) => void;
}

interface ChatTurn {
  id: string;
  query: string;
  response: ChatResponsePayload;
}

const STARTER_PILLS = [
  {
    label: "where do i sleep",
    tag: "ACCOMMODATIONS",
  },
  {
    label: "can i order lunch",
    tag: "DINING · 24H",
  },
  {
    label: "any fun activities",
    tag: "EXPERIENCES",
  },
  {
    label: "local attractions",
    tag: "AREA GUIDE",
  },
];

function formatConciergeDisplayText(raw: string): string {
  return raw
    .replace(/\s*\[[^\]\n]*\.md[^\]]*\]/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^\s*\*\s+/gm, "• ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function ConciergeStudio({
  geminiConfigured,
  topK,
  setTopK,
  threshold,
  setThreshold,
  promptVersion,
  setPromptVersion,
}: ConciergeStudioProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [expandedSources, setExpandedSources] = useState<
    Record<string, boolean>
  >({});
  const [paramsOpen, setParamsOpen] = useState(false);
  const [failedRequest, setFailedRequest] = useState<{
    query: string;
    message: string;
  } | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTo({
        top: feedRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [turns, loading, failedRequest]);

  async function submitQuery(queryText: string, clearInput = true) {
    const trimmed = queryText.trim();
    if (!trimmed || loading || trimmed.length > 500) return;

    setFailedRequest(null);
    setLoading(true);
    if (clearInput) setInput("");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const history = turns.slice(-3).flatMap((t) => [
        { role: "user" as const, content: t.query },
        ...(t.response.answer
          ? [{ role: "assistant" as const, content: t.response.answer }]
          : []),
      ]);

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          query: trimmed,
          topK,
          threshold,
          promptVersion,
          history,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | ChatResponsePayload
        | null;

      if (!res.ok || !data?.status) {
        setFailedRequest({
          query: trimmed,
          message:
            data?.errorMessage ||
            (res.status === 429
              ? "The Concierge service is experiencing high demand. Please retry in a few seconds."
              : "Unable to complete your request right now. Please retry or dial 0 for the Front Desk."),
        });
        return;
      }

      if (data.status === "error") {
        setFailedRequest({
          query: trimmed,
          message:
            data.errorMessage ||
            "The Concierge encountered a temporary interruption. Please retry or dial 0 for the Front Desk.",
        });
        return;
      }

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setTurns((prev) => [...prev, { id, query: trimmed, response: data }]);
    } catch (err) {
      const isTimeout = (err as { name?: string })?.name === "AbortError";
      setFailedRequest({
        query: trimmed,
        message: isTimeout
          ? "The Concierge request timed out. Please retry or dial 0 for immediate Front Desk assistance."
          : "Network interruption while contacting the Concierge service. Please check your connection and retry.",
      });
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitQuery(input);
  }

  function handleClearChat() {
    setTurns([]);
    setFailedRequest(null);
    setInput("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !loading) {
        submitQuery(input);
      }
    }
  }

  function toggleSources(id: string) {
    setExpandedSources((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const lastTurn = turns[turns.length - 1];

  return (
    <section
      id="concierge"
      className="scroll-mt-20 bg-[#0B2030] py-14 text-[#F5EDE2] md:py-20"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Header */}
        <FadeInUp className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="desert-mono text-[#E2705A]">
              LIVE HOSPITALITY INTELLIGENCE
            </span>
            <h2 className="font-desert-display mt-2 text-4xl text-[#F5EDE2] sm:text-6xl">
              THE{" "}
              <span className="desert-flourish text-[#E2705A]">Concierge</span>{" "}
              STUDIO
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setParamsOpen((v) => !v)}
              className={`desert-mono inline-flex items-center gap-2 rounded-[2px] border px-4 py-2.5 transition-colors duration-200 ${
                paramsOpen
                  ? "border-[#C64A32] bg-[#C64A32] text-[#F5EDE2]"
                  : "border-[#F5EDE2]/[0.14] bg-[#07141F] text-[#F5EDE2] hover:border-[#E2705A]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {paramsOpen ? "HIDE PARAMETERS" : "PARAMETERS"}
            </button>
            {(turns.length > 0 || failedRequest) && (
              <button
                type="button"
                onClick={handleClearChat}
                className="desert-mono inline-flex items-center gap-2 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-4 py-2.5 text-[#F5EDE2]/70 transition-colors duration-200 hover:border-[#C64A32] hover:text-[#F5EDE2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                CLEAR CHAT
              </button>
            )}
          </div>
        </FadeInUp>

        {/* Collapsible RAG Controls Panel */}
        <AnimatePresence initial={false}>
          {paramsOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="mb-6 overflow-hidden"
            >
              <div className="grid grid-cols-1 gap-6 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] p-5 md:grid-cols-3">
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <label
                      htmlFor="topk-slider"
                      className="desert-mono text-[#F5EDE2]/55"
                    >
                      RETRIEVAL TOP-K
                    </label>
                    <span className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] px-2.5 py-0.5 text-[#E2705A]">
                      K = {topK}
                    </span>
                  </div>
                  <input
                    id="topk-slider"
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={topK}
                    onChange={(e) => setTopK(Number(e.target.value))}
                    className="desert-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <label
                      htmlFor="threshold-slider"
                      className="desert-mono text-[#F5EDE2]/55"
                    >
                      RELEVANCE GATE
                    </label>
                    <span className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] px-2.5 py-0.5 text-[#E2705A]">
                      SCORE ≥ {threshold.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="threshold-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    className="desert-slider w-full"
                  />
                </div>

                <div>
                  <span className="desert-mono mb-2.5 block text-[#F5EDE2]/55">
                    PROMPT VERSION
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(["v1", "v2", "v3"] as PromptVersion[]).map((ver) => {
                      const active = promptVersion === ver;
                      return (
                        <button
                          key={ver}
                          type="button"
                          onClick={() => setPromptVersion(ver)}
                          className={`desert-mono rounded-[2px] border py-2 transition-colors duration-200 ${
                            active
                              ? "border-[#C64A32] bg-[#C64A32] text-[#F5EDE2]"
                              : "border-[#F5EDE2]/[0.14] bg-[#0B2030] text-[#F5EDE2]/60 hover:border-[#E2705A] hover:text-[#F5EDE2]"
                          }`}
                        >
                          {ver}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Missing GEMINI_API_KEY Banner */}
        {geminiConfigured === false && (
          <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-[2px] border border-[#E2705A]/45 bg-[#07141F] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E2705A]" />
              <div>
                <p className="desert-mono text-[#E2705A]">
                  GEMINI_API_KEY REQUIRED FOR LAYER-2 SYNTHESIS
                </p>
                <p className="font-desert-body mt-1 text-[15px] text-[#F5EDE2]/75">
                  Add <code className="text-[#F5EDE2]">GEMINI_API_KEY</code> to{" "}
                  <code className="text-[#F5EDE2]">.env.local</code> or Vercel
                  Environment Variables to enable live synthesis.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main Chat Container: Deepest Stage #07141F + hairline Cream divider */}
        <FadeInUp delay={0.06}>
          <div className="rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F]">
            {/* Telemetry Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5EDE2]/[0.14] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] text-[#E2705A]">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="font-desert-display text-sm text-[#F5EDE2]">
                    AURELIA GRAND CONCIERGE DESK
                  </p>
                  <p className="desert-mono mt-0.5 text-[#F5EDE2]/55">
                    {PROMPT_VERSIONS[promptVersion].label} · TOP-{topK} · GATE ≥{" "}
                    {threshold.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {lastTurn && (
                  <>
                    <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] px-2.5 py-1 text-[#F5EDE2]/75">
                      <Database className="h-3 w-3 text-[#E2705A]" />
                      SIM {lastTurn.response.maxScore.toFixed(3)}
                    </span>
                    <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] px-2.5 py-1 text-[#E2705A]">
                      <Clock className="h-3 w-3" />
                      {lastTurn.response.latencyMs} MS
                    </span>
                  </>
                )}
                {(turns.length > 0 || failedRequest) && (
                  <button
                    type="button"
                    onClick={handleClearChat}
                    className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] px-2.5 py-1 text-[#F5EDE2]/55 transition-colors hover:border-[#C64A32] hover:text-[#F5EDE2]"
                  >
                    RESET
                  </button>
                )}
              </div>
            </div>

            {/* Conversation Feed */}
            <div
              ref={feedRef}
              className="max-h-[470px] min-h-[360px] space-y-5 overflow-y-auto bg-[#07141F] p-5 sm:p-6"
            >
              {turns.length === 0 && !loading && !failedRequest && (
                <div className="py-3">
                  <span className="desert-mono text-[#E2705A]">
                    24/7 DIGITAL CONCIERGE · READY
                  </span>
                  <h3 className="font-desert-display mt-2 text-2xl text-[#F5EDE2] sm:text-3xl">
                    HOW MAY WE{" "}
                    <span className="desert-flourish text-[#E2705A]">
                      assist
                    </span>{" "}
                    YOUR STAY?
                  </h3>
                  <p className="font-desert-body mt-2 max-w-2xl text-[15px] text-[#F5EDE2]/65">
                    Select a starter inquiry below or ask naturally—casual
                    questions, typos, and multi-turn follow-ups resolve
                    seamlessly.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {STARTER_PILLS.map((pill) => (
                      <button
                        key={pill.label}
                        type="button"
                        disabled={loading}
                        onClick={() => submitQuery(pill.label)}
                        className="group flex flex-col items-start justify-between rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] p-4 text-left transition-colors duration-200 hover:border-[#C64A32] hover:bg-[#0B2030]/80 disabled:pointer-events-none disabled:opacity-45"
                      >
                        <span className="desert-mono text-[#E2705A] group-hover:text-[#F5EDE2]">
                          {pill.tag}
                        </span>
                        <span className="font-desert-body mt-1.5 text-[15px] text-[#F5EDE2]">
                          “{pill.label}”
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {turns.map((turn) => {
                const { response } = turn;
                const isDeclined = response.status === "declined";
                const isError = response.status === "error";
                const isExpanded = Boolean(expandedSources[turn.id]);

                return (
                  <motion.div
                    key={turn.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3"
                  >
                    {/* User Bubble (#C64A32 Coral + #F5EDE2 Cream text) */}
                    <div className="flex justify-end">
                      <div className="font-desert-body max-w-[85%] rounded-[2px] bg-[#C64A32] px-4 py-3 text-[15px] text-[#F5EDE2]">
                        {turn.query}
                      </div>
                    </div>

                    {/* Assistant Block (#0B2030 Deep Navy + hairline border) */}
                    <div className="rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] p-4 sm:p-5">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#F5EDE2]/[0.14] pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {isDeclined ? (
                            <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#E2705A]/60 bg-[#07141F] px-2.5 py-1 text-[#E2705A]">
                              <ShieldAlert className="h-3 w-3" />
                              {response.declinedReason === "scope_firewall"
                                ? "GUARDRAIL · SCOPE BLOCKED"
                                : "DECLINED · FRONT DESK HANDOFF"}
                            </span>
                          ) : isError ? (
                            <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#E2705A]/60 bg-[#07141F] px-2.5 py-1 text-[#E2705A]">
                              <AlertTriangle className="h-3 w-3" />
                              NOTICE
                            </span>
                          ) : response.isClarification ? (
                            <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-2.5 py-1 text-[#F5EDE2]">
                              <Sparkles className="h-3 w-3 text-[#E2705A]" />
                              CONCIERGE · CLARIFY
                            </span>
                          ) : response.isGreeting ? (
                            <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-2.5 py-1 text-[#F5EDE2]">
                              <Sparkles className="h-3 w-3 text-[#E2705A]" />
                              {response.intentType === "capabilities"
                                ? "CONCIERGE · CAPABILITIES"
                                : "CONCIERGE · GREETING"}
                            </span>
                          ) : (
                            <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] bg-[#C64A32] px-2.5 py-1 text-[#F5EDE2]">
                              <ShieldCheck className="h-3 w-3" />
                              GROUNDED · RAG ({response.promptVersion})
                            </span>
                          )}

                          {!isDeclined &&
                            !isError &&
                            !response.isGreeting &&
                            !response.isClarification &&
                            response.normalizedQuery && (
                              <span className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-2.5 py-1 text-[#F5EDE2]/70">
                                NORMALIZED → “{response.normalizedQuery}”
                              </span>
                            )}
                        </div>

                        <div className="desert-mono flex items-center gap-2 text-[#F5EDE2]/55">
                          <span>RETRIEVAL {response.retrievalMs}MS</span>
                          {response.generationMs > 0 && (
                            <span>· LLM {response.generationMs}MS</span>
                          )}
                          <span className="rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-2 py-0.5 text-[#E2705A]">
                            {response.latencyMs} MS
                          </span>
                        </div>
                      </div>

                      {isError ? (
                        <p className="font-desert-body text-[15px] text-[#E2705A]">
                          {response.errorMessage}
                        </p>
                      ) : (
                        <p className="font-desert-body text-[15px] whitespace-pre-wrap text-[#F5EDE2] sm:text-[16px]">
                          {formatConciergeDisplayText(response.answer)}
                        </p>
                      )}

                      {isDeclined && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F] px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <PhoneCall className="h-3.5 w-3.5 text-[#E2705A]" />
                            <span className="desert-mono text-[#F5EDE2]">
                              DIAL 0 · FRONT DESK
                            </span>
                          </div>
                          <span className="desert-mono text-[#F5EDE2]/55">
                            {response.declinedReason === "scope_firewall"
                              ? "BLOCKED BY 3-LAYER SCOPE FIREWALL"
                              : "BLOCKED BY RELEVANCE GATE"}
                          </span>
                        </div>
                      )}

                      {/* Collapsible Sources & Similarity Scores Drawer */}
                      {response.sources && response.sources.length > 0 && (
                        <div className="mt-4 border-t border-[#F5EDE2]/[0.14] pt-3">
                          <button
                            type="button"
                            onClick={() => toggleSources(turn.id)}
                            className="desert-mono flex w-full items-center justify-between rounded-[2px] px-2 py-1.5 text-left text-[#F5EDE2]/55 transition-colors hover:text-[#E2705A]"
                          >
                            <span>
                              SOURCES & SIMILARITY SCORES (
                              {response.sources.length})
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.25 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-3 divide-y divide-[#F5EDE2]/[0.14] rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#07141F]">
                                  {response.sources.map((src, idx) => (
                                    <div
                                      key={`${src.id}-${idx}`}
                                      className="p-3.5"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="desert-mono text-[#F5EDE2]">
                                          [{src.file}, {src.section}]
                                        </span>
                                        <span className="desert-mono rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] px-2 py-0.5 text-[#E2705A]">
                                          SCORE = {src.score.toFixed(4)}
                                        </span>
                                      </div>
                                      <p className="font-desert-body mt-2 text-xs text-[#F5EDE2]/65">
                                        {src.content}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {/* Loading State */}
              {loading && (
                <div className="rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] p-5">
                  <span className="desert-mono text-[#E2705A]">
                    CONSULTING AURELIA GRAND DOSSIERS
                    <span className="desert-cursor" aria-hidden="true" />
                  </span>
                  <div className="mt-3 space-y-2">
                    <div className="desert-loading-bar h-2 w-3/4" />
                    <div className="desert-loading-bar h-2 w-11/12" />
                    <div className="desert-loading-bar h-2 w-1/2" />
                  </div>
                </div>
              )}

              {/* Graceful Error Card with Retry */}
              {failedRequest && !loading && (
                <div className="rounded-[2px] border border-[#E2705A]/50 bg-[#0B2030] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E2705A]" />
                      <div>
                        <p className="desert-mono text-[#E2705A]">
                          TEMPORARY CONNECTION NOTICE
                        </p>
                        <p className="font-desert-body mt-1 text-[15px] text-[#F5EDE2]/85">
                          {failedRequest.message}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => submitQuery(failedRequest.query, false)}
                      className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] bg-[#C64A32] px-4 py-2 text-[#F5EDE2] transition-colors hover:bg-[#A83D28]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      RETRY
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-[#F5EDE2]/[0.14] pt-2.5">
                    <PhoneCall className="h-3.5 w-3.5 text-[#E2705A]" />
                    <span className="desert-mono text-[#F5EDE2]">
                      DIAL 0 · FRONT DESK
                    </span>
                    <span className="desert-mono text-[#F5EDE2]/55">
                      FOR IMMEDIATE LIVE ASSISTANCE
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-[#F5EDE2]/[0.14] bg-[#07141F] p-4 sm:px-6"
            >
              <div className="flex items-end gap-3">
                <textarea
                  rows={1}
                  maxLength={500}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about check-out, lunch, activities, local attractions, spa, or say hello..."
                  className="font-desert-body max-h-28 min-h-[46px] w-full resize-none rounded-[2px] border border-[#F5EDE2]/[0.14] bg-[#0B2030] px-4 py-2.5 text-[15px] text-[#F5EDE2] placeholder-[#F5EDE2]/35 outline-none transition-colors focus:border-[#E2705A]"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="desert-mono inline-flex h-[46px] shrink-0 items-center gap-2 rounded-[2px] bg-[#C64A32] px-6 text-[#F5EDE2] transition-colors duration-200 hover:bg-[#A83D28] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>{loading ? "WORKING" : "SEND"}</span>
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="desert-mono mt-2.5 flex items-center justify-between text-[#F5EDE2]/55">
                <span>ENTER TO SEND · SHIFT+ENTER FOR NEW LINE</span>
                <span
                  className={
                    input.length >= 460 ? "text-[#E2705A]" : "text-[#F5EDE2]/55"
                  }
                >
                  {input.length} / 500
                </span>
              </div>
            </form>
          </div>
        </FadeInUp>
      </div>
    </section>
  );
}
