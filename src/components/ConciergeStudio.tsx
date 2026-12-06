"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Clock,
  Database,
  Layers,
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
    label: "What time is checkout?",
    tag: "Direct Fact",
  },
  {
    label: "Is the pool open late, and do I need a towel?",
    tag: "Two-Part",
  },
  {
    label: "wen is brekfast",
    tag: "Typo Resilient",
  },
  {
    label: "What's the weather tomorrow?",
    tag: "Refusal Gate",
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
  const [controlsOpen, setControlsOpen] = useState(true);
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

  const lastTurn = turns[turns.length - 1];

  return (
    <section
      id="concierge"
      className="relative scroll-mt-24 overflow-hidden border-t border-white/10 bg-[#0f172a] py-24 text-white sm:py-32"
    >
      {/* 1px Architectural Grid Overlay */}
      <div className="grid-overlay-dark pointer-events-none absolute inset-0 z-0" />

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        {/* Section Header */}
        <FadeInUp className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="eyebrow-display text-indigo-400">
              Live Hospitality Intelligence
            </span>
            <h2 className="font-editorial mt-3 text-4xl font-semibold text-white sm:text-5xl">
              Concierge Studio
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-300">
              Test live guest inquiries, inspect exact cosine similarity
              scores, and tune the{" "}
              <span className="font-brand text-indigo-300">
                {threshold.toFixed(2)}
              </span>{" "}
              relevance gate in real time.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className="glass-soft font-brand inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium text-slate-100 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#6366f1]/50 hover:bg-white/10"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#6366f1]" />
              {controlsOpen ? "Hide RAG Controls" : "Show RAG Controls"}
            </button>
            {(turns.length > 0 || failedRequest) && (
              <button
                type="button"
                onClick={handleClearChat}
                className="glass-soft font-brand inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium text-slate-300 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Chat
              </button>
            )}
          </div>
        </FadeInUp>

        {/* Missing GEMINI_API_KEY Configuration Banner */}
        {geminiConfigured === false && (
          <div className="glass-soft mb-8 flex flex-col items-start justify-between gap-4 rounded-2xl border-amber-400/30 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <p className="font-brand text-sm font-semibold text-white">
                  GEMINI_API_KEY Required for Layer-2 Synthesis
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  Layer-1 vector retrieval (<code className="text-white">all-MiniLM-L6-v2</code>) and the{" "}
                  <code className="text-white">{threshold.toFixed(2)}</code> relevance gate are active. Add{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                    GEMINI_API_KEY
                  </code>{" "}
                  to <code className="text-white">.env.local</code> or Vercel Environment Variables to enable Gemini responses.
                </p>
              </div>
            </div>
            <span className="eyebrow-display shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-amber-300">
              Layer 1 Active
            </span>
          </div>
        )}

        {/* Ambient Outer Glow behind the Live Concierge Chat Frame */}
        <FadeInUp delay={0.1} className="relative">
          <div
            className="ambient-outer-glow pointer-events-none absolute -inset-4 z-0 rounded-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left/Main Chat Window (Strong Glassmorphism) */}
            <div
              className={`glass-strong flex min-h-[600px] flex-col justify-between rounded-3xl p-6 sm:p-8 ${
                controlsOpen ? "lg:col-span-8" : "lg:col-span-12"
              }`}
            >
              {/* Top Telemetry Header */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6366f1]/20 text-indigo-300 ring-1 ring-[#6366f1]/40">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-brand text-sm font-semibold tracking-tight text-white">
                      Aurelia Grand Concierge Desk
                    </p>
                    <p className="font-brand text-xs text-slate-400">
                      {PROMPT_VERSIONS[promptVersion].label} · Top-{topK} · Gate
                      ≥ {threshold.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  {lastTurn && (
                    <>
                      <span className="glass-soft font-brand inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-slate-300">
                        <Database className="h-3 w-3 text-[#6366f1]" />
                        max sim:{" "}
                        <strong className="text-white">
                          {lastTurn.response.maxScore.toFixed(3)}
                        </strong>
                      </span>
                      <span className="glass-soft font-brand inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-slate-300">
                        <Clock className="h-3 w-3 text-indigo-300" />
                        <strong className="text-white">
                          {lastTurn.response.latencyMs} ms
                        </strong>
                      </span>
                    </>
                  )}
                  {(turns.length > 0 || failedRequest) && (
                    <button
                      type="button"
                      onClick={handleClearChat}
                      className="glass-soft font-brand inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-slate-300 transition-colors hover:border-white/25 hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear Chat
                    </button>
                  )}
                </div>
              </div>

              {/* Conversation Feed / Empty State */}
              <div
                ref={feedRef}
                className="max-h-[460px] flex-1 space-y-6 overflow-y-auto pr-1"
              >
                {turns.length === 0 && !loading && !failedRequest && (
                  <div className="flex h-full flex-col justify-center py-6">
                    <span className="eyebrow-display text-indigo-400">
                      24/7 Digital Concierge · Ready
                    </span>
                    <h3 className="font-editorial mt-3 text-2xl font-medium text-white sm:text-3xl">
                      How may we assist your stay at Hotel Aurelia Grand?
                    </h3>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                      Choose a curated guest prompt below or ask naturally—even
                      with greetings or shorthand—about dining, pool hours, spa
                      treatments, transfers, or hotel policies.
                    </p>

                    <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {STARTER_PILLS.map((pill) => (
                        <button
                          key={pill.label}
                          type="button"
                          disabled={loading}
                          onClick={() => submitQuery(pill.label)}
                          className="glass-soft group flex flex-col items-start justify-between rounded-2xl p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#6366f1]/60 hover:bg-white/10 hover:shadow-lg hover:shadow-[#6366f1]/10 disabled:pointer-events-none disabled:opacity-50"
                        >
                          <span className="eyebrow-display text-[10px] text-indigo-300">
                            {pill.tag}
                          </span>
                          <span className="mt-1.5 text-sm font-medium text-slate-100 group-hover:text-white">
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

                  return (
                    <motion.div
                      key={turn.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="space-y-4"
                    >
                      {/* User Bubble */}
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#6366f1] px-5 py-3 text-sm font-medium text-white shadow-md shadow-[#6366f1]/20">
                          {turn.query}
                        </div>
                      </div>

                      {/* Concierge Response Card */}
                      <div
                        className={`glass-soft rounded-2xl p-5 sm:p-6 ${
                          isDeclined
                            ? "border-rose-400/30"
                            : isError
                              ? "border-amber-400/35"
                              : "border-white/10"
                        }`}
                      >
                        {/* Badges & Latency */}
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {isDeclined ? (
                              <span className="font-brand inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-[11px] font-semibold tracking-tight text-rose-300">
                                <ShieldAlert className="h-3 w-3" />
                                {response.declinedReason === "scope_firewall"
                                  ? "GUARDRAIL · SCOPE BLOCKED"
                                  : "DECLINED · FRONT DESK HANDOFF"}
                              </span>
                            ) : isError ? (
                              <span className="font-brand inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold tracking-tight text-amber-300">
                                <AlertTriangle className="h-3 w-3" />
                                NOTICE
                              </span>
                            ) : response.isClarification ? (
                              <span className="font-brand inline-flex items-center gap-1.5 rounded-full border border-[#6366f1]/40 bg-[#6366f1]/20 px-3 py-1 text-[11px] font-semibold tracking-tight text-indigo-200">
                                <Sparkles className="h-3 w-3" />
                                CONCIERGE · CLARIFY
                              </span>
                            ) : response.isGreeting ? (
                              <span className="font-brand inline-flex items-center gap-1.5 rounded-full border border-[#6366f1]/40 bg-[#6366f1]/20 px-3 py-1 text-[11px] font-semibold tracking-tight text-indigo-200">
                                <Sparkles className="h-3 w-3" />
                                {response.intentType === "capabilities"
                                  ? "CONCIERGE · CAPABILITIES"
                                  : "CONCIERGE · GREETING"}
                              </span>
                            ) : (
                              <span className="font-brand inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold tracking-tight text-emerald-300">
                                <ShieldCheck className="h-3 w-3" />
                                GROUNDED · RAG ({response.promptVersion})
                              </span>
                            )}

                            {!isDeclined &&
                              !isError &&
                              !response.isGreeting &&
                              !response.isClarification &&
                              response.normalizedQuery && (
                                <span className="font-brand rounded-full border border-indigo-400/30 bg-[#6366f1]/15 px-2.5 py-1 text-[11px] font-medium text-indigo-200">
                                  Normalized → “{response.normalizedQuery}”
                                </span>
                              )}

                            {response.declinedReason === "relevance_gate" && (
                              <span className="font-brand rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                                Gate: {response.maxScore.toFixed(3)} &lt;{" "}
                                {response.threshold.toFixed(2)}
                              </span>
                            )}
                          </div>

                          <div className="font-brand flex items-center gap-2 text-[11px] text-slate-400">
                            <span>Retrieval {response.retrievalMs}ms</span>
                            {response.generationMs > 0 && (
                              <span>· LLM {response.generationMs}ms</span>
                            )}
                            <span className="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-white">
                              {response.latencyMs} ms
                            </span>
                          </div>
                        </div>

                        {/* Response Text */}
                        {isError ? (
                          <p className="text-sm leading-relaxed text-amber-200">
                            {response.errorMessage}
                          </p>
                        ) : (
                          <p className="text-base leading-relaxed whitespace-pre-wrap text-slate-100">
                            {formatConciergeDisplayText(response.answer)}
                          </p>
                        )}

                        {/* Dial 0 Front Desk Indicator */}
                        {isDeclined && (
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <PhoneCall className="h-4 w-4 text-rose-300" />
                              <span className="font-brand text-xs font-semibold tracking-wide text-white uppercase">
                                Dial 0 · Front Desk
                              </span>
                            </div>
                            <span className="text-xs text-slate-300">
                              {response.declinedReason === "scope_firewall"
                                ? "Off-topic / prompt-injection task blocked by Scope Firewall"
                                : response.declinedReason === "relevance_gate"
                                  ? "Blocked prior to LLM synthesis — zero hallucination guarantee"
                                  : "Strict context boundary enforced"}
                            </span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {/* Active Loading State */}
                {loading && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-soft rounded-2xl p-6"
                  >
                    <div className="mb-3 flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#6366f1]" />
                      <span className="font-brand text-xs font-medium text-indigo-200">
                        Consulting Aurelia Grand dossiers
                        <span className="typing-cursor" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      <div className="shimmer-dark h-3 w-3/4 rounded-full" />
                      <div className="shimmer-dark h-3 w-11/12 rounded-full" />
                      <div className="shimmer-dark h-3 w-1/2 rounded-full" />
                    </div>
                  </motion.div>
                )}

                {failedRequest && !loading && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-soft rounded-2xl border-amber-400/35 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                          <AlertTriangle className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-brand text-xs font-semibold tracking-wide text-amber-200 uppercase">
                            Temporary Connection Notice
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-slate-200">
                            {failedRequest.message}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => submitQuery(failedRequest.query, false)}
                        className="font-brand inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#6366f1] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#4f46e5]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    </div>
                    <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-xs text-slate-300">
                      <PhoneCall className="h-3.5 w-3.5 text-indigo-300" />
                      <span className="font-brand font-semibold text-white uppercase">
                        Dial 0 · Front Desk
                      </span>
                      <span>for immediate 24/7 live assistance.</span>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Input Bar (Enter to send, Shift+Enter for new line, 500-char limit) */}
              <form
                onSubmit={handleSubmit}
                className="mt-6 border-t border-white/10 pt-5"
              >
                <div className="flex items-end gap-3">
                  <textarea
                    rows={1}
                    maxLength={500}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about check-out, dining hours, spa, pets, airport shuttle, or say hello..."
                    className="max-h-28 min-h-[48px] w-full resize-none rounded-2xl border border-white/15 bg-[#0f172a]/85 px-5 py-3 text-sm leading-relaxed text-white placeholder-slate-400 outline-none transition-all focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/50"
                    disabled={loading}
                  />
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="font-brand inline-flex h-[48px] shrink-0 items-center gap-2 rounded-full bg-[#6366f1] px-6 text-xs font-semibold text-white shadow-md shadow-[#6366f1]/25 transition-all duration-200 hover:bg-[#4f46e5] focus:ring-2 focus:ring-[#6366f1] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{loading ? "Thinking" : "Send"}</span>
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="font-brand mt-2 flex items-center justify-between px-2 text-[11px] text-slate-400">
                  <span>Enter to send · Shift+Enter for new line</span>
                  <span
                    className={
                      input.length >= 460 ? "text-amber-300" : "text-slate-400"
                    }
                  >
                    {input.length} / 500
                  </span>
                </div>
              </form>
            </div>

            {/* Right/Collapsible Controls Panel (Strong Glassmorphism) */}
            {controlsOpen && (
              <aside className="glass-strong flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-4">
                <div className="space-y-7">
                  <div className="border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-[#6366f1]" />
                      <span className="eyebrow-display text-white">
                        RAG Runtime Controls
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      Tune retrieval depth, similarity gating, and prompt
                      engineering versions live.
                    </p>
                  </div>

                  {/* Top-K Slider */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor="topk-slider"
                        className="eyebrow-display text-slate-300"
                      >
                        Retrieval Top-K
                      </label>
                      <span className="font-brand rounded-lg bg-[#6366f1]/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-200">
                        k = {topK}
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
                      className="indigo-slider w-full"
                    />
                    <div className="font-brand mt-1.5 flex justify-between text-[11px] text-slate-400">
                      <span>1 chunk</span>
                      <span>Default: 5</span>
                      <span>8 chunks</span>
                    </div>
                  </div>

                  {/* Relevance Gate Slider */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor="threshold-slider"
                        className="eyebrow-display text-slate-300"
                      >
                        Relevance Gate
                      </label>
                      <span className="font-brand rounded-lg bg-[#6366f1]/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-200">
                        cos ≥ {threshold.toFixed(2)}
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
                      className="indigo-slider w-full"
                    />
                    <div className="font-brand mt-1.5 flex justify-between text-[11px] text-slate-400">
                      <span>0.00 (Off)</span>
                      <span>Default: 0.28</span>
                      <span>1.00 (Strict)</span>
                    </div>
                  </div>

                  {/* Prompt Version Toggle with AnimatePresence */}
                  <div>
                    <span className="eyebrow-display block text-slate-300">
                      Prompt Evolution
                    </span>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {(["v1", "v2", "v3"] as PromptVersion[]).map((ver) => {
                        const active = promptVersion === ver;
                        return (
                          <button
                            key={ver}
                            type="button"
                            onClick={() => setPromptVersion(ver)}
                            className={`font-brand relative rounded-xl border px-3 py-2.5 text-center transition-all duration-200 ${
                              active
                                ? "border-[#6366f1] bg-[#6366f1] text-white shadow-sm shadow-[#6366f1]/30"
                                : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
                            }`}
                          >
                            <span className="block text-xs font-bold uppercase">
                              {ver}
                            </span>
                            <span className="block text-[10px] opacity-85">
                              {ver === "v1"
                                ? "Initial"
                                : ver === "v2"
                                  ? "Refined"
                                  : "Final"}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="glass-soft mt-3 overflow-hidden rounded-2xl p-3.5">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={promptVersion}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.22, ease: "easeOut" }}
                        >
                          <p className="font-brand text-xs font-semibold text-indigo-300">
                            {PROMPT_VERSIONS[promptVersion].label}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                            {PROMPT_VERSIONS[promptVersion].subtitle}
                          </p>
                          <pre className="mt-2.5 overflow-x-auto rounded-xl border border-white/10 bg-[#0f172a]/90 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-slate-200">
                            {PROMPT_VERSIONS[promptVersion].systemPrompt}
                          </pre>
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </div>
                </div>

                <div className="font-brand mt-6 border-t border-white/10 pt-4 text-[11px] text-slate-400">
                  Model: <span className="text-white">gemini-3.5-flash-lite</span>{" "}
                  · Temp <span className="text-white">0.1</span> ·{" "}
                  <span className="text-white">all-MiniLM-L6-v2</span>
                </div>
              </aside>
            )}
          </div>
        </FadeInUp>
      </div>
    </section>
  );
}
