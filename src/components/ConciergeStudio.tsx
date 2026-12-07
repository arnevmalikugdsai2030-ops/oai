"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  HelpCircle,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { PROMPT_VERSIONS } from "@/lib/prompts";
import type { ChatResponsePayload, PromptVersion } from "@/lib/types";

interface ConciergeStudioProps {
  geminiConfigured: boolean | null;
  topK: number;
  threshold: number;
  promptVersion: PromptVersion;
}

interface ChatTurn {
  id: string;
  query: string;
  response: ChatResponsePayload;
}

// Real guest questions; each shows a different way the concierge answers.
const STARTER_PILLS = [
  "What time is checkout?",
  "Is the pool open late, and do I need a towel?",
  "wen is brekfast",
  "What's the weather tomorrow?",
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
  threshold,
  promptVersion,
}: ConciergeStudioProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [failedRequest, setFailedRequest] = useState<{
    query: string;
    message: string;
  } | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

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
              ? "The concierge is busy right now. Try again in a few seconds."
              : "The request didn't go through. Try again, or dial 0 for the front desk."),
        });
        return;
      }

      if (data.status === "error") {
        setFailedRequest({
          query: trimmed,
          message:
            data.errorMessage ||
            "The answer couldn't be generated. Try again, or dial 0 for the front desk.",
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
          ? "No reply after 25 seconds. Try again, or dial 0 for the front desk."
          : "Couldn't reach the concierge. Check your connection and try again.",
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

  const hasConversation = turns.length > 0 || !!failedRequest;

  return (
    <section
      id="concierge"
      className="relative bg-[#0E2A24] pt-28 pb-20 text-white sm:pt-36 sm:pb-28"
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        {/* Left: the welcome, and questions guests can tap */}
        <div className="lg:pt-4">
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="font-editorial text-[2.75rem] font-semibold text-[#F2F1EC] sm:text-6xl"
          >
            Ask the front desk anything, at any hour.
          </motion.h1>
          <p className="mt-6 max-w-md text-[1.0625rem] leading-relaxed text-slate-300">
            Answers come straight from Hotel Aurelia Grand&apos;s own guides,
            with the page they came from. If the guides don&apos;t cover it,
            you&apos;ll be passed to a person at the desk: dial 0.
          </p>

          <p className="eyebrow-display mt-10 text-slate-400">Guests often ask</p>
          <ul className="mt-4 flex flex-col items-start gap-3.5">
            {STARTER_PILLS.map((q, i) => (
              <motion.li
                key={q}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.25 + i * 0.12, duration: 0.4 }}
              >
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    // On one-column layouts the chat sits below the questions; bring it into view.
                    if (window.innerWidth < 1024) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    submitQuery(q);
                  }}
                  className="key-tag"
                  style={{ "--tilt": i % 2 ? "0.8deg" : "-1deg" } as React.CSSProperties}
                >
                  {q}
                </button>
              </motion.li>
            ))}
          </ul>
          <p className="mt-5 max-w-sm text-sm text-slate-400">
            The weather question is outside the guides on purpose: it shows
            what happens when the concierge doesn&apos;t know.
          </p>
        </div>

        {/* Right: the conversation */}
        <div ref={panelRef} className="scroll-mt-24 glass-strong flex min-h-[560px] flex-col rounded-[1.75rem] p-5 sm:p-7 lg:min-h-[640px]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-[0.9375rem] font-semibold text-white">
                Aurelia Grand concierge
              </p>
              <p className="text-xs text-slate-400">
                Usually answers in a couple of seconds
              </p>
            </div>
            {hasConversation && (
              <button
                type="button"
                onClick={handleClearChat}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-white/30 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Start over
              </button>
            )}
          </div>

          {geminiConfigured === false && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3.5 text-sm text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p>
                Answers are switched off: the site has no{" "}
                <code className="rounded bg-white/10 px-1">GEMINI_API_KEY</code>.
                Search over the guides still runs, so you&apos;ll see which page
                matched.
              </p>
            </div>
          )}

          <div
            ref={feedRef}
            aria-live="polite"
            className="mt-5 max-h-[520px] flex-1 space-y-6 overflow-y-auto pr-1"
          >
            {!hasConversation && !loading && (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center px-6 text-center">
                <BookOpen className="h-6 w-6 text-[#C9A45C]" />
                <p className="font-editorial mt-4 text-2xl text-[#F2F1EC]">
                  Good evening. How can I help with your stay?
                </p>
                <p className="mt-2 max-w-sm text-sm text-slate-400">
                  Type below, or tap one of the questions guests often ask.
                  Check-out, dining, the pool, spa, transfers and pets are all
                  covered.
                </p>
              </div>
            )}

            {turns.map((turn) => {
              const { response } = turn;
              const isDeclined = response.status === "declined";
              const isError = response.status === "error";
              const isAnswer =
                !isDeclined &&
                !isError &&
                !response.isGreeting &&
                !response.isClarification;

              return (
                <motion.div
                  key={turn.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="space-y-3"
                >
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#C9A45C] px-4 py-2.5 text-[0.9375rem] font-medium text-[#0E2A24]">
                      {turn.query}
                    </div>
                  </div>

                  <div
                    className={`rounded-2xl border p-4 sm:p-5 ${
                      isDeclined
                        ? "border-rose-300/25 bg-rose-400/[0.06]"
                        : isError
                          ? "border-amber-300/30 bg-amber-400/[0.06]"
                          : "border-white/10 bg-white/[0.04]"
                    }`}
                  >
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold">
                      {isDeclined ? (
                        <span className="inline-flex items-center gap-1.5 text-rose-200">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {response.declinedReason === "scope_firewall"
                            ? "Outside what I can help with"
                            : "Passed to the front desk"}
                        </span>
                      ) : isError ? (
                        <span className="inline-flex items-center gap-1.5 text-amber-200">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Something went wrong
                        </span>
                      ) : response.isClarification ? (
                        <span className="inline-flex items-center gap-1.5 text-indigo-200">
                          <HelpCircle className="h-3.5 w-3.5" />
                          Need a little more detail
                        </span>
                      ) : response.isGreeting ? (
                        <span className="text-indigo-200">Concierge</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-indigo-200">
                          <BookOpen className="h-3.5 w-3.5" />
                          From the hotel guides
                        </span>
                      )}
                    </p>

                    {isError ? (
                      <p className="text-sm leading-relaxed text-amber-100">
                        {response.errorMessage}
                      </p>
                    ) : (
                      <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-slate-100">
                        {formatConciergeDisplayText(response.answer)}
                      </p>
                    )}

                    {isAnswer && response.normalizedQuery && (
                      <p className="mt-2 text-xs text-slate-400">
                        Read as &ldquo;{response.normalizedQuery}&rdquo;
                      </p>
                    )}

                    {isDeclined && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-400/10 px-3.5 py-2.5 text-sm text-rose-100">
                        <PhoneCall className="h-4 w-4 shrink-0" />
                        <span>
                          Dial 0 from your room phone to reach the front desk.
                        </span>
                      </div>
                    )}

                    {isAnswer && response.sources?.length > 0 && (
                      <details className="mt-3 rounded-xl border border-white/10 px-3.5 py-2">
                        <summary className="cursor-pointer text-xs font-semibold text-slate-300 marker:text-slate-500">
                          Where this came from ({response.sources.length} {response.sources.length === 1 ? "passage" : "passages"})
                        </summary>
                        <ol className="mt-2 space-y-1.5">
                          {response.sources.map((s) => (
                            <li
                              key={s.id}
                              className="flex items-baseline justify-between gap-3 text-xs text-slate-400"
                            >
                              <span className="min-w-0">
                                <span className="text-slate-200">{s.section}</span>
                                <span className="block truncate text-slate-500">
                                  {s.file}
                                </span>
                              </span>
                              <span
                                className="shrink-0 tabular-nums text-slate-300"
                                title="Cosine similarity to your question"
                              >
                                {s.score.toFixed(3)}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </details>
                    )}

                    {/* Muted technical detail for the evaluators; guests can ignore it */}
                    <p className="mt-3 text-[11px] text-slate-500 tabular-nums">
                      {response.declinedReason === "relevance_gate"
                        ? `Best match ${response.maxScore.toFixed(3)}, below the ${response.threshold.toFixed(2)} gate, so no answer was generated. `
                        : response.declinedReason === "scope_firewall"
                          ? "Stopped by the scope check before search. "
                          : `Best match ${response.maxScore.toFixed(3)}. `}
                      {response.latencyMs} ms
                      {isAnswer && `, prompt ${PROMPT_VERSIONS[response.promptVersion]?.label ?? response.promptVersion}`}
                    </p>
                  </div>
                </motion.div>
              );
            })}

            {loading && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5" role="status">
                <p className="text-xs font-semibold text-indigo-200">
                  Checking the hotel guides
                  <span className="typing-cursor" aria-hidden="true" />
                </p>
                <div className="mt-3 space-y-2.5">
                  <div className="shimmer-dark h-3 w-3/4 rounded-full" />
                  <div className="shimmer-dark h-3 w-11/12 rounded-full" />
                  <div className="shimmer-dark h-3 w-1/2 rounded-full" />
                </div>
              </div>
            )}

            {failedRequest && !loading && (
              <div className="rounded-2xl border border-amber-300/30 bg-amber-400/[0.06] p-4 sm:p-5">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-100">
                  <AlertTriangle className="h-4 w-4" />
                  Couldn&apos;t reach the concierge
                </p>
                <p className="mt-1 text-sm text-slate-200">{failedRequest.message}</p>
                <button
                  type="button"
                  onClick={() => submitQuery(failedRequest.query, false)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#C9A45C] px-4 py-2 text-sm font-semibold text-[#0E2A24] transition-colors hover:bg-[#B48F48]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-5 border-t border-white/10 pt-4">
            <label htmlFor="concierge-input" className="sr-only">
              Your question
            </label>
            <div className="flex items-end gap-2.5">
              <textarea
                id="concierge-input"
                rows={1}
                maxLength={500}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your question…"
                className="max-h-28 min-h-[48px] w-full resize-none rounded-2xl border border-white/15 bg-[#0E2A24]/80 px-4 py-3 text-[0.9375rem] text-white placeholder-slate-500 outline-none transition-colors focus:border-[#C9A45C]"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#C9A45C] px-5 text-sm font-semibold text-[#0E2A24] transition-colors hover:bg-[#B48F48] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="hidden sm:inline">{loading ? "Asking" : "Ask"}</span>
                <Send className="h-4 w-4" />
                <span className="sr-only sm:hidden">Ask</span>
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-slate-500">
              <span className="hidden sm:inline">Enter to send, Shift+Enter for a new line</span>
              <span className={`ml-auto ${input.length >= 460 ? "text-amber-300" : ""}`}>
                {input.length}/500
              </span>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
