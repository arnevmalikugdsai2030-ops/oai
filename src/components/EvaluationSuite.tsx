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

  const countsByCategory = useMemo(() => {
    const counts: Record<string, number> = {
      "Direct Fact": 0,
      "Two-Part": 0,
      "Paraphrase / Typo": 0,
      "Out of Scope": 0,
    };
    for (const q of initialQueries) {
      if (counts[q.category] !== undefined) counts[q.category]++;
    }
    return counts;
  }, [initialQueries]);

  const kpiCards = [
    {
      label: `Retrieval Hit@${summary?.topK ?? topK}`,
      value: summary ? `${summary.retrievalHitAtK}%` : "—",
      sub: `Target dossier chunk in top ${summary?.topK ?? topK}`,
      coral: true,
    },
    {
      label: "Decline Accuracy",
      value: summary ? `${summary.declineAccuracy}%` : "—",
      sub: `Gate + refusal across ${initialQueries.length} queries`,
      coral: false,
    },
    {
      label: "Groundedness",
      value: summary
        ? summary.llmEnabled
          ? `${summary.groundednessRate}%`
          : "KEY REQ"
        : "—",
      sub:
        geminiConfigured === false
          ? "Add GEMINI_API_KEY for Layer-2 scoring"
          : "Verified citations & fact alignment",
      coral: true,
    },
    {
      label: "Avg Latency",
      value: summary ? `${summary.avgLatencyMs} MS` : "—",
      sub: "End-to-end retrieval + synthesis",
      coral: false,
    },
  ];

  const filterTabs: Array<{ key: FilterTab; label: string }> = [
    { key: "ALL", label: `All (${initialQueries.length})` },
    {
      key: "Direct Fact",
      label: `Direct Fact (${countsByCategory["Direct Fact"]})`,
    },
    { key: "Two-Part", label: `Two-Part (${countsByCategory["Two-Part"]})` },
    {
      key: "Paraphrase / Typo",
      label: `Paraphrase / Typo (${countsByCategory["Paraphrase / Typo"]})`,
    },
    {
      key: "Out of Scope",
      label: `Out of Scope (${countsByCategory["Out of Scope"]})`,
    },
  ];

  return (
    <section
      id="evaluation"
      className="scroll-mt-20 bg-[#F0E5D4] py-14 text-[#33291E] md:py-20"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Header & Benchmark Trigger */}
        <FadeInUp className="mb-10 flex flex-col justify-between gap-6 border-b border-[#33291E]/[0.16] pb-8 lg:flex-row lg:items-end">
          <div>
            <span className="desert-mono text-[#C64A32]">
              AUTOMATED QA & ERROR ANALYSIS SUITE
            </span>
            <h2 className="font-desert-display mt-2 text-4xl text-[#33291E] sm:text-6xl">
              BENCHMARK{" "}
              <span className="desert-flourish text-[#C64A32]">
                Evaluation
              </span>
            </h2>
            <p className="font-desert-body mt-4 max-w-2xl text-[15px] text-[#33291E]/75 sm:text-[16px]">
              Live {initialQueries.length}-query benchmark executed against{" "}
              <span className="desert-mono rounded-[2px] bg-[#E6D8C3] px-2 py-0.5 text-[#33291E]">
                TOP-{topK} · GATE {threshold.toFixed(2)} · PROMPT{" "}
                {promptVersion}
              </span>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={runBenchmark}
            disabled={running}
            className="desert-mono inline-flex shrink-0 items-center justify-center gap-3 rounded-[2px] bg-[#C64A32] px-7 py-4 text-[#F5EDE2] transition-colors duration-200 hover:bg-[#A83D28] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running ? (
              <>
                <Activity className="h-3.5 w-3.5 animate-spin" />
                RUNNING {initialQueries.length} QUERIES...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                RUN EVALUATION BENCHMARK
              </>
            )}
          </button>
        </FadeInUp>

        {/* KPI Cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpiCards.map((kpi, idx) => (
            <FadeInUp key={kpi.label} delay={idx * 0.06}>
              <div className="h-full rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2] p-5 transition-colors duration-200 hover:border-[#C64A32]">
                <span className="desert-mono block text-[#33291E]/58">
                  {kpi.label}
                </span>
                <p
                  className={`font-desert-display mt-3 text-3xl sm:text-4xl ${
                    kpi.coral ? "text-[#C64A32]" : "text-[#33291E]"
                  }`}
                >
                  {kpi.value}
                </p>
                <p className="font-desert-body mt-2.5 text-[13px] text-[#33291E]/65">
                  {kpi.sub}
                </p>
              </div>
            </FadeInUp>
          ))}
        </div>

        {/* Status Banner */}
        {errorMsg && (
          <div className="mb-6 flex items-center gap-3 rounded-[2px] border border-[#C64A32] bg-[#C64A32] px-4 py-3 text-sm text-[#F5EDE2]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key)}
                  className={`desert-mono rounded-[2px] border px-3.5 py-2 transition-colors duration-200 ${
                    isActive
                      ? "border-[#C64A32] bg-[#C64A32] text-[#F5EDE2]"
                      : "border-[#33291E]/[0.16] bg-[#F5EDE2] text-[#33291E]/75 hover:border-[#C64A32] hover:text-[#33291E]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}

            {summary && (
              <button
                type="button"
                onClick={() => setActiveFilter("FAILURES")}
                className={`desert-mono rounded-[2px] border px-3.5 py-2 transition-colors duration-200 ${
                  activeFilter === "FAILURES"
                    ? "border-[#C64A32] bg-[#C64A32] text-[#F5EDE2]"
                    : "border-[#C64A32]/60 bg-[#F5EDE2] text-[#C64A32] hover:bg-[#C64A32] hover:text-[#F5EDE2]"
                }`}
              >
                FAILURES ({failureCount})
              </button>
            )}
          </div>

          {summary && (
            <span className="desert-mono rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2] px-3.5 py-1.5 text-[#C64A32]">
              OVERALL PASS RATE: {summary.overallPassRate}%
            </span>
          )}
        </div>

        {/* Benchmark Results Table */}
        <FadeInUp delay={0.08}>
          <div className="overflow-hidden rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#33291E]/[0.16] bg-[#E6D8C3]">
                    <th className="desert-mono px-5 py-3.5 text-[#33291E]/75">
                      ID
                    </th>
                    <th className="desert-mono px-4 py-3.5 text-[#33291E]/75">
                      Category
                    </th>
                    <th className="desert-mono px-4 py-3.5 text-[#33291E]/75">
                      Guest Query
                    </th>
                    <th className="desert-mono px-4 py-3.5 text-[#33291E]/75">
                      Max Sim
                    </th>
                    <th className="desert-mono px-4 py-3.5 text-[#33291E]/75">
                      Status
                    </th>
                    <th className="desert-mono px-5 py-3.5 text-right text-[#33291E]/75">
                      Inspect
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#33291E]/[0.16]">
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="font-desert-body px-6 py-10 text-center text-sm text-[#33291E]/60"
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
                            <tr className="transition-colors hover:bg-[#E6D8C3]/50">
                              <td className="desert-mono px-5 py-3.5 text-[#33291E]/75">
                                {q.id}
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`desert-mono inline-block rounded-[2px] border px-2.5 py-0.5 ${
                                    q.category === "Out of Scope"
                                      ? "border-[#C64A32] bg-[#C64A32] text-[#F5EDE2]"
                                      : "border-[#33291E]/[0.16] bg-[#F0E5D4] text-[#33291E]"
                                  }`}
                                >
                                  {q.category}
                                </span>
                              </td>
                              <td className="font-desert-body px-4 py-3.5 text-[15px] text-[#33291E]">
                                {q.query}
                              </td>
                              <td className="desert-mono px-4 py-3.5 text-[#33291E]/55">
                                —
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="desert-mono text-[#33291E]/58">
                                  READY
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedRow(isOpen ? null : id)
                                  }
                                  className="inline-flex items-center gap-1 rounded-[2px] border border-[#33291E]/[0.16] bg-[#F0E5D4] p-1.5 text-[#33291E]/75 transition-colors hover:border-[#C64A32] hover:text-[#C64A32]"
                                >
                                  {isOpen ? (
                                    <ChevronUp className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr className="bg-[#F0E5D4]">
                                <td colSpan={6} className="px-6 py-4">
                                  <p className="font-desert-body text-xs leading-relaxed text-[#33291E]">
                                    <span className="desert-mono mr-2 text-[#C64A32]">
                                      EXPECTED REFERENCE:
                                    </span>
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
                            className={`transition-colors hover:bg-[#E6D8C3]/50 ${
                              !res.overallPass ? "bg-[#C64A32]/10" : ""
                            }`}
                          >
                            <td className="desert-mono px-5 py-3.5 text-[#33291E]/75">
                              {res.id}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`desert-mono inline-block rounded-[2px] border px-2.5 py-0.5 ${
                                  res.category === "Out of Scope"
                                    ? "border-[#C64A32] bg-[#C64A32] text-[#F5EDE2]"
                                    : "border-[#33291E]/[0.16] bg-[#F0E5D4] text-[#33291E]"
                                }`}
                              >
                                {res.category}
                              </span>
                            </td>
                            <td className="font-desert-body max-w-md px-4 py-3.5 text-[15px] text-[#33291E]">
                              {res.query}
                            </td>
                            <td className="desert-mono px-4 py-3.5">
                              <span
                                className={
                                  res.maxScore >= threshold
                                    ? "text-[#C64A32]"
                                    : "text-[#33291E]/55"
                                }
                              >
                                {res.maxScore.toFixed(3)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              {res.overallPass ? (
                                <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#33291E]/[0.16] bg-[#E6D8C3] px-2.5 py-0.5 text-[#33291E]">
                                  <CheckCircle2 className="h-3 w-3 text-[#C64A32]" />
                                  PASS
                                </span>
                              ) : (
                                <span className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] bg-[#C64A32] px-2.5 py-0.5 text-[#F5EDE2]">
                                  <XCircle className="h-3 w-3" />
                                  REVIEW
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRow(isOpen ? null : id)
                                }
                                className="desert-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#33291E]/[0.16] bg-[#F0E5D4] px-2.5 py-1 text-[#33291E]/75 transition-colors hover:border-[#C64A32] hover:text-[#C64A32]"
                              >
                                <span>{res.latencyMs}MS</span>
                                {isOpen ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </td>
                          </tr>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <tr className="bg-[#F0E5D4]">
                                <td colSpan={6} className="px-6 py-5">
                                  <motion.div
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.2 }}
                                    className="grid grid-cols-1 gap-4 lg:grid-cols-12"
                                  >
                                    <div className="space-y-3 lg:col-span-7">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="desert-mono text-[#C64A32]">
                                          PIPELINE OUTPUT ({res.actualStatus})
                                        </span>
                                        {res.actualStatus === "declined" && (
                                          <span className="desert-mono inline-flex items-center gap-1 rounded-[2px] bg-[#C64A32] px-2 py-0.5 text-[#F5EDE2]">
                                            <ShieldAlert className="h-3 w-3" />
                                            HANDOFF
                                          </span>
                                        )}
                                      </div>
                                      <p className="font-desert-body rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2] p-4 text-[14px] whitespace-pre-wrap text-[#33291E]">
                                        {res.answer.replace(
                                          /\*\*([^*]+)\*\*/g,
                                          "$1"
                                        )}
                                      </p>
                                      <div className="desert-mono flex flex-wrap gap-5 text-[#33291E]/65">
                                        <span>
                                          RETRIEVAL HIT:{" "}
                                          <span className="text-[#C64A32]">
                                            {res.retrievalHit ? "YES" : "NO"}
                                          </span>
                                        </span>
                                        <span>
                                          DECLINE ALIGNMENT:{" "}
                                          <span className="text-[#C64A32]">
                                            {res.declineCorrect ? "YES" : "NO"}
                                          </span>
                                        </span>
                                        <span>
                                          GROUNDEDNESS:{" "}
                                          <span className="text-[#C64A32]">
                                            {res.groundedPass ? "PASS" : "FAIL"}
                                          </span>
                                        </span>
                                      </div>
                                    </div>

                                    <div className="space-y-2 lg:col-span-5">
                                      <span className="desert-mono block text-[#33291E]/65">
                                        TOP RETRIEVED CHUNKS
                                      </span>
                                      <div className="divide-y divide-[#33291E]/[0.16] rounded-[2px] border border-[#33291E]/[0.16] bg-[#F5EDE2]">
                                        {res.sources.slice(0, 3).map((s, i) => (
                                          <div
                                            key={`${s.id}-${i}`}
                                            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                                          >
                                            <span className="font-desert-body text-[#33291E]">
                                              [{s.file}, {s.section}]
                                            </span>
                                            <span className="desert-mono text-[#C64A32]">
                                              {s.score.toFixed(4)}
                                            </span>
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
