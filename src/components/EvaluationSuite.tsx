"use client";

import React, { useMemo, useState } from "react";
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
        setErrorMsg(data?.errorMessage || "The test run failed. Try again.");
        return;
      }
      setSummary(data as EvalSummary);
    } catch {
      setErrorMsg("Couldn't reach the test runner. Check your connection and try again.");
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

  const figures = [
    {
      label: "Right guide found",
      value: summary ? `${summary.retrievalHitAtK}%` : "–",
      note: `Correct passage among the top ${summary?.topK ?? topK}`,
    },
    {
      label: "Answered or declined correctly",
      value: summary ? `${summary.declineAccuracy}%` : "–",
      note: "Answers what it should, hands off what it should",
    },
    {
      label: "Answers backed by the guides",
      value: summary ? (summary.llmEnabled ? `${summary.groundednessRate}%` : "Off") : "–",
      note:
        geminiConfigured === false
          ? "Needs GEMINI_API_KEY to score"
          : "Checked against the cited passages",
    },
    {
      label: "Average reply time",
      value: !summary
        ? "–"
        : summary.avgLatencyMs < 1000
          ? `${summary.avgLatencyMs} ms`
          : `${(summary.avgLatencyMs / 1000).toFixed(1)} s`,
      note: "Search plus writing the answer",
    },
  ];

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: "ALL", label: "All", count: initialQueries.length },
    { id: "Direct Fact", label: "Single facts", count: 15 },
    { id: "Two-Part", label: "Two-part", count: 5 },
    { id: "Paraphrase / Typo", label: "Typos and rewording", count: 5 },
    { id: "Out of Scope", label: "Out of scope", count: 5 },
  ];
  if (summary) tabs.push({ id: "FAILURES", label: "Needs review", count: failureCount });

  const yesNo = (ok: boolean) => (
    <strong className={ok ? "text-emerald-300" : "text-rose-300"}>{ok ? "yes" : "no"}</strong>
  );

  return (
    <section id="evaluation" className="scroll-mt-24 bg-[#0E2A24] py-20 text-white sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <h2 className="font-editorial text-4xl font-semibold text-[#F2F1EC] sm:text-5xl">
              Test results
            </h2>
            <p className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-slate-300">
              Thirty questions with known answers: 15 single facts, 5 two-part
              questions, 5 with typos or rewording, and 5 the concierge should
              turn down. Run them against the live concierge to see how it does.
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Top {topK} passages, relevance gate {threshold.toFixed(2)}, prompt{" "}
              {promptVersion}
            </p>
          </div>

          <button
            type="button"
            onClick={runBenchmark}
            disabled={running}
            className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full bg-[#C9A45C] px-6 py-3.5 text-sm font-semibold text-[#0E2A24] transition-colors hover:bg-[#B48F48] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? (
              <>
                <Activity className="h-4 w-4 animate-spin" />
                Running the 30 tests…
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                {summary ? "Run the tests again" : "Run the 30 tests"}
              </>
            )}
          </button>
        </div>

        {/* Results read as one ledger line, not four cards */}
        <dl className="mt-12 grid grid-cols-2 border-y border-white/10 lg:grid-cols-4">
          {figures.map((f, i) => (
            <div
              key={f.label}
              className={`py-6 pr-4 ${i % 2 ? "pl-4 sm:pl-6" : ""} ${i > 0 ? "lg:border-l lg:border-white/10 lg:pl-6" : ""} ${i % 2 ? "border-l border-white/10 lg:border-l" : ""} ${i < 2 ? "border-b border-white/10 lg:border-b-0" : ""}`}
            >
              <dt className="text-sm text-slate-300">{f.label}</dt>
              <dd className="font-editorial mt-1 text-4xl font-semibold text-[#E8D2A0] tabular-nums sm:text-5xl">
                {f.value}
              </dd>
              <dd className="mt-1 text-xs text-slate-500">{f.note}</dd>
            </div>
          ))}
        </dl>

        {errorMsg && (
          <p className="mt-6 flex items-center gap-2.5 rounded-xl border border-rose-300/30 bg-rose-400/10 p-4 text-sm text-rose-100">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </p>
        )}

        {summary && !summary.llmEnabled && (
          <p className="mt-6 rounded-xl border border-amber-300/30 bg-amber-400/10 p-4 text-sm text-amber-100">
            Only the search and the relevance gate were tested, because the
            site has no <code className="text-white">GEMINI_API_KEY</code>. The
            first two figures are real; answers weren&apos;t generated.
          </p>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-x-1 gap-y-2" role="tablist" aria-label="Filter questions">
            {tabs.map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    active
                      ? tab.id === "FAILURES"
                        ? "bg-rose-300 font-semibold text-[#0E2A24]"
                        : "bg-[#C9A45C] font-semibold text-[#0E2A24]"
                      : tab.id === "FAILURES"
                        ? "text-rose-200 hover:bg-white/5"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {tab.label} <span className="tabular-nums opacity-70">{tab.count}</span>
                </button>
              );
            })}
          </div>
          {summary && (
            <p className="text-sm text-slate-300">
              Passed overall:{" "}
              <strong className="text-white tabular-nums">{summary.overallPassRate}%</strong>
            </p>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/15 text-xs text-slate-400">
                <th className="py-3 pr-3 font-medium">#</th>
                <th className="py-3 pr-4 font-medium">Question</th>
                <th className="hidden py-3 pr-4 font-medium sm:table-cell">Type</th>
                <th className="hidden py-3 pr-4 font-medium whitespace-nowrap sm:table-cell">
                  Best match
                </th>
                <th className="py-3 pr-3 font-medium">Result</th>
                <th className="py-3 text-right font-medium">
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-400">
                    No questions in this group.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const id = row.item.id;
                  const isOpen = expandedRow === id;
                  const res = row.mode === "evaluated" ? row.item : null;
                  const toggle = (
                    <button
                      type="button"
                      onClick={() => setExpandedRow(isOpen ? null : id)}
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? "Hide" : "Show"} details for ${id}`}
                      className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
                    >
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  );

                  return (
                    <React.Fragment key={id}>
                      <tr className={res && !res.overallPass ? "bg-rose-400/[0.06]" : ""}>
                        <td className="py-4 pr-3 align-top text-sm text-slate-500 tabular-nums">
                          {id.replace(/^Q0?/, "")}
                        </td>
                        <td className="max-w-md py-4 pr-4 align-top text-[0.9375rem] text-slate-100">
                          {row.item.query}
                          <span className="mt-1 block text-xs text-slate-500 sm:hidden">
                            {row.item.category}
                            {res && `, best match ${res.maxScore.toFixed(3)}`}
                          </span>
                        </td>
                        <td className="hidden py-4 pr-4 align-top text-sm text-slate-400 sm:table-cell">
                          {row.item.category}
                        </td>
                        <td className="hidden py-4 pr-4 align-top text-sm tabular-nums sm:table-cell">
                          {res ? (
                            <span className={res.maxScore >= threshold ? "text-slate-200" : "text-rose-200"}>
                              {res.maxScore.toFixed(3)}
                            </span>
                          ) : (
                            <span className="text-slate-600">–</span>
                          )}
                        </td>
                        <td className="py-4 pr-3 align-top text-sm whitespace-nowrap">
                          {!res ? (
                            <span className="text-slate-500">Not run</span>
                          ) : res.overallPass ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-300">
                              <CheckCircle2 className="h-4 w-4" />
                              Passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-rose-200">
                              <XCircle className="h-4 w-4" />
                              Needs review
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right align-top">{toggle}</td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={6} className="pb-6">
                            {!res ? (
                              <p className="rounded-xl bg-white/[0.04] p-4 text-sm text-slate-300">
                                <span className="text-slate-400">Expected answer: </span>
                                {(row.item as EvalQuery).referenceAnswer}
                              </p>
                            ) : (
                              <div className="grid gap-5 rounded-xl bg-white/[0.04] p-4 sm:p-5 lg:grid-cols-12">
                                <div className="lg:col-span-7">
                                  <p className="text-xs text-slate-400">
                                    What the concierge said
                                    {res.actualStatus === "declined" && (
                                      <span className="ml-2 inline-flex items-center gap-1 text-rose-200">
                                        <ShieldAlert className="h-3 w-3" />
                                        passed to the front desk
                                      </span>
                                    )}
                                  </p>
                                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-slate-100">
                                    {res.answer.replace(/\*\*([^*]+)\*\*/g, "$1")}
                                  </p>
                                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
                                    <span>Right guide found: {yesNo(res.retrievalHit)}</span>
                                    <span>Answered or declined correctly: {yesNo(res.declineCorrect)}</span>
                                    <span>Backed by the guides: {yesNo(res.groundedPass)}</span>
                                    <span className="tabular-nums">{res.latencyMs} ms</span>
                                  </p>
                                </div>
                                <div className="lg:col-span-5">
                                  <p className="text-xs text-slate-400">Closest passages</p>
                                  <ol className="mt-2 space-y-2">
                                    {res.sources.slice(0, 3).map((s, i) => (
                                      <li
                                        key={`${s.id}-${i}`}
                                        className="flex items-baseline justify-between gap-3 text-xs"
                                      >
                                        <span className="min-w-0">
                                          <span className="text-slate-200">{s.section}</span>
                                          <span className="block truncate text-slate-500">{s.file}</span>
                                        </span>
                                        <span className="shrink-0 text-slate-300 tabular-nums">
                                          {s.score.toFixed(3)}
                                        </span>
                                      </li>
                                    ))}
                                  </ol>
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
