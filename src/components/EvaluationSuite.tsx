"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import type {
  EvalQuery,
  EvalQueryResult,
  EvalSummary,
  PromptVersion,
} from "@/lib/types";
import { FadeInUp } from "./MotionPrimitives";

interface EvaluationSuiteProps {
  initialQueries: EvalQuery[];
  topK: number;
  threshold: number;
  promptVersion: PromptVersion;
  geminiConfigured: boolean | null;
}

type FilterTab =
  | "ALL"
  | "Direct Fact"
  | "Two-Part"
  | "Paraphrase / Typo"
  | "Out of Scope"
  | "FAILURES";

export default function EvaluationSuite({
  initialQueries,
  topK,
  threshold,
  promptVersion,
  geminiConfigured,
}: EvaluationSuiteProps) {
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<EvalSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterTab>("ALL");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  async function runBenchmark() {
    if (running) return;
    setRunning(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topK,
          threshold,
          promptVersion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.errorMessage || "Evaluation run failed.");
        return;
      }
      setSummary(data as EvalSummary);
    } catch {
      setErrorMsg("Unable to reach evaluation endpoint. Please retry.");
    } finally {
      setRunning(false);
    }
  }

  const rows: Array<
    | { mode: "evaluated"; item: EvalQueryResult }
    | { mode: "preview"; item: EvalQuery }
  > = useMemo(() => {
    if (summary) {
      return summary.results
        .filter((r) => {
          if (activeFilter === "ALL") return true;
          if (activeFilter === "FAILURES") return !r.overallPass;
          return r.category === activeFilter;
        })
        .map((item) => ({ mode: "evaluated", item }));
    }

    return initialQueries
      .filter((q) => {
        if (activeFilter === "ALL" || activeFilter === "FAILURES") return true;
        return q.category === activeFilter;
      })
      .map((item) => ({ mode: "preview", item }));
  }, [summary, initialQueries, activeFilter]);

  const failureCount = summary
    ? summary.results.filter((r) => !r.overallPass).length
    : 0;

  const kpiCards = [
    {
      label: `Retrieval Hit@${summary?.topK ?? topK}`,
      value: summary ? `${summary.retrievalHitAtK}%` : "—",
      sub: `Target dossier chunk in top ${summary?.topK ?? topK}`,
      accentClass: "text-indigo-300",
    },
    {
      label: "Decline Accuracy",
      value: summary ? `${summary.declineAccuracy}%` : "—",
      sub: "Gate + refusal precision across 30 queries",
      accentClass: "text-white",
    },
    {
      label: "Groundedness",
      value: summary
        ? summary.llmEnabled
          ? `${summary.groundednessRate}%`
          : "Key Req."
        : "—",
      sub:
        geminiConfigured === false
          ? "Add GEMINI_API_KEY for Layer-2 scoring"
          : "Verified citations & fact alignment",
      accentClass: "text-emerald-300",
    },
    {
      label: "Avg Latency",
      value: summary ? `${summary.avgLatencyMs} ms` : "—",
      sub: "End-to-end retrieval + synthesis",
      accentClass: "text-white",
    },
  ];

  return (
    <section
      id="evaluation"
      className="relative scroll-mt-24 overflow-hidden bg-[#0f172a] py-20 text-white sm:py-28"
    >
      {/* Subtle 1px Architectural Grid + Ambient Glow */}
      <div className="grid-overlay-dark pointer-events-none absolute inset-0 z-0" />
      <div
        className="ambient-outer-glow pointer-events-none absolute top-12 right-0 left-0 z-0 mx-auto h-[420px] max-w-5xl rounded-full"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        {/* Header & Benchmark Trigger */}
        <FadeInUp className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="eyebrow-display text-indigo-400">
              Automated QA & Error Analysis Suite
            </span>
            <h2 className="font-editorial mt-3 text-4xl font-semibold text-white sm:text-5xl">
              30-Query Evaluation Suite
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
              Labelled benchmark across Direct Fact (15), Two-Part (5),
              Paraphrase / Typo (5), and Out of Scope (5) queries executed live
              against{" "}
              <span className="font-brand font-semibold text-indigo-300">
                Top-{topK} · Gate {threshold.toFixed(2)} · Prompt{" "}
                {promptVersion}
              </span>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={runBenchmark}
            disabled={running}
            className="font-brand inline-flex shrink-0 items-center justify-center gap-3 rounded-full bg-[#6366f1] px-8 py-4 text-xs font-semibold tracking-wide text-white uppercase shadow-lg shadow-[#6366f1]/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#4f46e5] focus:ring-2 focus:ring-[#6366f1] focus:ring-offset-2 focus:ring-offset-[#0f172a] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? (
              <>
                <Activity className="h-4 w-4 animate-spin" />
                Running 30 Queries...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Run 30-Query Benchmark
              </>
            )}
          </button>
        </FadeInUp>

        {/* Staggered KPI Grid (Dark Glassmorphic Cards) */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpiCards.map((kpi, idx) => (
            <FadeInUp key={kpi.label} delay={idx * 0.08}>
              <div className="glass-strong h-full rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#6366f1]/45">
                <span className="eyebrow-display text-slate-400">
                  {kpi.label}
                </span>
                <p
                  className={`font-brand mt-2 text-3xl font-bold tracking-tight sm:text-4xl ${kpi.accentClass}`}
                >
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
              </div>
            </FadeInUp>
          ))}
        </div>

        {errorMsg && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-4 text-sm text-rose-100">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>{errorMsg}</span>
          </div>
        )}

        {summary && !summary.llmEnabled && (
          <div className="glass-soft mb-6 flex items-center gap-3 rounded-2xl border-amber-400/30 p-4 text-xs text-amber-200">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Benchmark ran in <strong>Layer-1 Retrieval + Gate mode</strong>{" "}
              because <code className="font-mono text-white">GEMINI_API_KEY</code>{" "}
              is not set. Retrieval Hit@K and Gate Decline Accuracy reflect live
              vector measurements.
            </span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "ALL", label: "All (30)" },
                { id: "Direct Fact", label: "Direct Fact (15)" },
                { id: "Two-Part", label: "Two-Part (5)" },
                { id: "Paraphrase / Typo", label: "Paraphrase / Typo (5)" },
                { id: "Out of Scope", label: "Out of Scope (5)" },
              ] as Array<{ id: FilterTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`font-brand rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  activeFilter === tab.id
                    ? "border-[#6366f1] bg-[#6366f1] text-white shadow-sm shadow-[#6366f1]/30"
                    : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {summary && (
              <button
                type="button"
                onClick={() => setActiveFilter("FAILURES")}
                className={`font-brand rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  activeFilter === "FAILURES"
                    ? "border-rose-500 bg-rose-500 text-white"
                    : "border-rose-400/30 bg-rose-500/15 text-rose-300 hover:border-rose-400/60"
                }`}
              >
                Failures Only ({failureCount})
              </button>
            )}
          </div>

          {summary && (
            <span className="eyebrow-display text-slate-400">
              Overall Pass Rate:{" "}
              <strong className="text-white">
                {summary.overallPassRate}%
              </strong>
            </span>
          )}
        </div>

        {/* Benchmark Results Table (Dark Glassmorphic Container) */}
        <FadeInUp delay={0.1}>
          <div className="glass-strong overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0f172a]/70">
                    <th className="eyebrow-display px-3 py-4 sm:px-5 text-slate-400">
                      ID
                    </th>
                    <th className="eyebrow-display hidden px-3 py-4 sm:px-4 text-slate-400 sm:table-cell">
                      Category
                    </th>
                    <th className="eyebrow-display px-3 py-4 sm:px-4 text-slate-400">
                      Guest Query
                    </th>
                    <th className="eyebrow-display hidden px-3 py-4 whitespace-nowrap text-slate-400 sm:table-cell sm:px-4">
                      Max Sim
                    </th>
                    <th className="eyebrow-display px-3 py-4 sm:px-4 text-slate-400">
                      Status
                    </th>
                    <th className="eyebrow-display px-3 py-4 sm:px-5 text-right text-slate-400">
                      <span className="sr-only sm:not-sr-only">Inspect</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-12 text-center text-sm text-slate-400"
                      >
                        No queries match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => {
                      const id = row.item.id;
                      const isOpen = expandedRow === id;

                      if (row.mode === "preview") {
                        const q = row.item;
                        return (
                          <React.Fragment key={id}>
                            <tr className="transition-colors hover:bg-white/[0.04]">
                              <td className="font-brand px-3 py-4 sm:px-5 text-xs font-semibold text-slate-400">
                                {q.id}
                              </td>
                              <td className="hidden px-3 py-4 sm:px-4 sm:table-cell">
                                <span
                                  className={`font-brand inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                    q.category === "Out of Scope"
                                      ? "border-rose-400/30 bg-rose-500/15 text-rose-300"
                                      : "border-white/10 bg-white/5 text-slate-200"
                                  }`}
                                >
                                  {q.category}
                                </span>
                              </td>
                              <td className="px-3 py-4 sm:px-4 text-sm text-slate-100">
                                {q.query}
                              </td>
                              <td className="font-brand hidden px-3 py-4 text-xs text-slate-500 sm:table-cell sm:px-4">
                                —
                              </td>
                              <td className="px-3 py-4 sm:px-4">
                                <span className="font-brand text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                                  Ready
                                </span>
                              </td>
                              <td className="px-3 py-4 sm:px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedRow(isOpen ? null : id)
                                  }
                                  aria-expanded={isOpen}
                                  aria-label={`${isOpen ? "Hide" : "Show"} details for ${id}`}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 transition-colors hover:text-indigo-300"
                                >
                                  {isOpen ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </button>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr className="bg-[#0f172a]/70">
                                <td colSpan={6} className="px-6 py-4">
                                  <p className="text-xs leading-relaxed text-slate-300">
                                    <strong className="font-brand text-indigo-300 uppercase">
                                      Expected Reference:
                                    </strong>{" "}
                                    {q.referenceAnswer}
                                  </p>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      }

                      const res = row.item;
                      return (
                        <React.Fragment key={id}>
                          <tr
                            className={`transition-colors hover:bg-white/[0.04] ${
                              !res.overallPass ? "bg-rose-500/[0.06]" : ""
                            }`}
                          >
                            <td className="font-brand px-3 py-4 sm:px-5 text-xs font-semibold text-slate-400">
                              {res.id}
                            </td>
                            <td className="hidden px-3 py-4 sm:px-4 sm:table-cell">
                              <span
                                className={`font-brand inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                  res.category === "Out of Scope"
                                    ? "border-rose-400/30 bg-rose-500/15 text-rose-300"
                                    : "border-white/10 bg-white/5 text-slate-200"
                                }`}
                              >
                                {res.category}
                              </span>
                            </td>
                            <td className="max-w-md px-3 py-4 sm:px-4 text-sm text-slate-100">
                              {res.query}
                              {/* Max-sim column is hidden on phones; show the score under the query instead */}
                              <span
                                className={`font-brand mt-1 block text-[11px] font-semibold sm:hidden ${
                                  res.maxScore >= threshold ? "text-indigo-300" : "text-rose-300"
                                }`}
                              >
                                sim {res.maxScore.toFixed(3)}
                              </span>
                            </td>
                            <td className="font-brand hidden px-3 py-4 text-xs font-semibold sm:table-cell sm:px-4">
                              <span
                                className={
                                  res.maxScore >= threshold
                                    ? "text-indigo-300"
                                    : "text-rose-300"
                                }
                              >
                                {res.maxScore.toFixed(3)}
                              </span>
                            </td>
                            <td className="px-3 py-4 sm:px-4">
                              {res.overallPass ? (
                                <span className="font-brand inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                                  <CheckCircle2 className="h-4 w-4" />
                                  PASS
                                </span>
                              ) : (
                                <span className="font-brand inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                                  <XCircle className="h-4 w-4" />
                                  REVIEW
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-4 sm:px-5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRow(isOpen ? null : id)
                                }
                                aria-expanded={isOpen}
                                aria-label={`${isOpen ? "Hide" : "Show"} details for ${id}`}
                                className="font-brand inline-flex items-center gap-1 text-xs font-semibold text-slate-300 transition-colors hover:text-indigo-300"
                              >
                                <span className="hidden text-[11px] sm:inline">
                                  {res.latencyMs}ms
                                </span>
                                {isOpen ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </button>
                            </td>
                          </tr>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <tr className="bg-[#0f172a]/75">
                                <td colSpan={6} className="px-6 py-5">
                                  <motion.div
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.2 }}
                                    className="grid grid-cols-1 gap-4 lg:grid-cols-12"
                                  >
                                    <div className="space-y-2 lg:col-span-7">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="eyebrow-display text-indigo-300">
                                          Pipeline Output ({res.actualStatus})
                                        </span>
                                        {res.actualStatus === "declined" && (
                                          <span className="font-brand inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-rose-300 uppercase">
                                            <ShieldAlert className="h-3 w-3" />
                                            Handoff
                                          </span>
                                        )}
                                      </div>
                                      <p className="glass-soft rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-100">
                                        {res.answer.replace(
                                          /\*\*([^*]+)\*\*/g,
                                          "$1"
                                        )}
                                      </p>
                                      <div className="font-brand flex flex-wrap gap-4 text-[11px] text-slate-400">
                                        <span>
                                          Retrieval Hit:{" "}
                                          <strong
                                            className={
                                              res.retrievalHit
                                                ? "text-emerald-300"
                                                : "text-rose-300"
                                            }
                                          >
                                            {res.retrievalHit ? "YES" : "NO"}
                                          </strong>
                                        </span>
                                        <span>
                                          Decline/Answer Alignment:{" "}
                                          <strong
                                            className={
                                              res.declineCorrect
                                                ? "text-emerald-300"
                                                : "text-rose-300"
                                            }
                                          >
                                            {res.declineCorrect ? "YES" : "NO"}
                                          </strong>
                                        </span>
                                        <span>
                                          Groundedness:{" "}
                                          <strong
                                            className={
                                              res.groundedPass
                                                ? "text-emerald-300"
                                                : "text-rose-300"
                                            }
                                          >
                                            {res.groundedPass ? "PASS" : "FAIL"}
                                          </strong>
                                        </span>
                                      </div>
                                    </div>

                                    <div className="space-y-2 lg:col-span-5">
                                      <span className="eyebrow-display text-slate-400">
                                        Top Retrieved Chunks
                                      </span>
                                      <div className="space-y-2">
                                        {res.sources.slice(0, 3).map((s, i) => (
                                          <div
                                            key={`${s.id}-${i}`}
                                            className="glass-soft rounded-xl p-3 text-xs"
                                          >
                                            <div className="font-brand flex items-center justify-between gap-2">
                                              <span className="font-semibold text-slate-100">
                                                [{s.file}, {s.section}]
                                              </span>
                                              <span className="font-semibold text-indigo-300">
                                                {s.score.toFixed(4)}
                                              </span>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </motion.div>
                                </td>
                              </tr>
                            )}
                          </AnimatePresence>
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </FadeInUp>
      </div>
    </section>
  );
}
