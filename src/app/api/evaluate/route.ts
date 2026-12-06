import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { isGeminiConfigured, retrieveTopK, runConciergeRAG } from "@/lib/rag";
import type {
  EvalQuery,
  EvalQueryResult,
  EvalSummary,
  PromptVersion,
} from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const EVAL_PATH = path.join(process.cwd(), "data", "eval_queries.json");

function evaluateGroundedness(
  answer: string,
  expectedBehavior: "answer" | "decline",
  expectedKeywords: string[]
): boolean {
  const lower = answer.toLowerCase();
  if (expectedBehavior === "decline") {
    return (
      lower.includes("dial 0") &&
      (lower.includes("i don't have that information") ||
        lower.includes("can only") ||
        lower.includes("cannot assist"))
    );
  }
  const hasCitation = /\[[^\]]+\.md[^\]]*\]/.test(answer);
  const keywordMatch =
    expectedKeywords.length === 0 ||
    expectedKeywords.some((kw) => lower.includes(kw.toLowerCase()));
  const notRefused = !lower.includes("i don't have that information");
  return notRefused && (hasCitation || keywordMatch);
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () =>
    next()
  );
  await Promise.all(runners);
  return results;
}

export async function GET() {
  try {
    const raw = fs.readFileSync(EVAL_PATH, "utf-8");
    const queries = JSON.parse(raw) as EvalQuery[];
    return NextResponse.json({
      geminiConfigured: isGeminiConfigured(),
      queries,
    });
  } catch (err) {
    console.error("[/api/evaluate GET] Error:", err);
    return NextResponse.json(
      { errorMessage: "Unable to load evaluation dataset." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const topK =
      typeof body?.topK === "number" && Number.isFinite(body.topK)
        ? body.topK
        : 5;
    const threshold =
      typeof body?.threshold === "number" && Number.isFinite(body.threshold)
        ? body.threshold
        : 0.28;
    const promptVersion: PromptVersion =
      body?.promptVersion === "v1" ||
      body?.promptVersion === "v2" ||
      body?.promptVersion === "v3"
        ? body.promptVersion
        : "v3";

    const raw = fs.readFileSync(EVAL_PATH, "utf-8");
    const queries = JSON.parse(raw) as EvalQuery[];
    const llmEnabled = isGeminiConfigured();

    // Warm up embedder sequentially on first query before concurrent batch
    if (queries.length > 0) {
      await retrieveTopK(queries[0].query, topK);
    }

    let llmCallCounter = 0;
    const results = await runWithConcurrency<EvalQuery, EvalQueryResult>(
      queries,
      3,
      async (item) => {
        if (!llmEnabled) {
          const t0 = performance.now();
          const { sources, maxScore } = await retrieveTopK(item.query, topK);
          const declinedByGate = maxScore < threshold;
          const retrievalHit =
            item.expectedBehavior === "decline"
              ? true
              : sources.some((s) => item.expectedSourceFiles.includes(s.file));
          const declineCorrect =
            item.expectedBehavior === "decline"
              ? declinedByGate
              : !declinedByGate;

          return {
            id: item.id,
            category: item.category,
            query: item.query,
            expectedBehavior: item.expectedBehavior,
            actualStatus: declinedByGate ? "declined" : "grounded",
            answer: declinedByGate
              ? `I don't have that information in the Hotel Aurelia Grand knowledge base. Please contact the front desk (dial 0) for assistance.`
              : "[Retrieval-only mode: configure GEMINI_API_KEY for Gemini Flash synthesis]",
            maxScore,
            topSourceFile: sources[0]?.file ?? null,
            topSourceSection: sources[0]?.section ?? null,
            retrievalHit,
            declineCorrect,
            groundedPass: declineCorrect && retrievalHit,
            overallPass: retrievalHit && declineCorrect,
            latencyMs: Math.round(performance.now() - t0),
            sources,
          };
        }

        // Distribute across gemini-3.5-flash-lite (15 RPM) and gemini-3.1-flash-lite (15 RPM) = 30 RPM capacity
        const { maxScore: preScore } = await retrieveTopK(item.query, topK);
        let preferredModel = "gemini-3.5-flash-lite";
        if (preScore >= threshold) {
          const callSlot = llmCallCounter++;
          preferredModel =
            callSlot % 2 === 0
              ? "gemini-3.5-flash-lite"
              : "gemini-3.1-flash-lite";
        }

        try {
          const res = await runConciergeRAG({
            query: item.query,
            topK,
            threshold,
            promptVersion,
            preferredModel,
          });

          const retrievalHit =
            item.expectedBehavior === "decline"
              ? true
              : res.sources.some((s) => item.expectedSourceFiles.includes(s.file));

          const declineCorrect =
            item.expectedBehavior === "decline"
              ? res.status === "declined"
              : res.status === "grounded";

          const groundedPass =
            res.status === "error"
              ? false
              : evaluateGroundedness(
                  res.answer,
                  item.expectedBehavior,
                  item.expectedKeywords
                );

          const overallPass = retrievalHit && declineCorrect && groundedPass;

          return {
            id: item.id,
            category: item.category,
            query: item.query,
            expectedBehavior: item.expectedBehavior,
            actualStatus: res.status,
            answer: res.answer || res.errorMessage || "",
            maxScore: res.maxScore,
            topSourceFile: res.sources[0]?.file ?? null,
            topSourceSection: res.sources[0]?.section ?? null,
            retrievalHit,
            declineCorrect,
            groundedPass,
            overallPass,
            latencyMs: res.latencyMs,
            sources: res.sources,
          };
        } catch {
          return {
            id: item.id,
            category: item.category,
            query: item.query,
            expectedBehavior: item.expectedBehavior,
            actualStatus: "error",
            answer: "Rate limit or transient API error during benchmark.",
            maxScore: 0,
            topSourceFile: null,
            topSourceSection: null,
            retrievalHit: false,
            declineCorrect: false,
            groundedPass: false,
            overallPass: false,
            latencyMs: 0,
            sources: [],
          };
        }
      }
    );

    const answerable = results.filter((r) => r.expectedBehavior === "answer");
    const retrievalHitAtK =
      answerable.length > 0
        ? Math.round(
            (answerable.filter((r) => r.retrievalHit).length /
              answerable.length) *
              1000
          ) / 10
        : 100;

    const declineAccuracy =
      Math.round(
        (results.filter((r) => r.declineCorrect).length / results.length) * 1000
      ) / 10;

    const groundednessRate =
      Math.round(
        (results.filter((r) => r.groundedPass).length / results.length) * 1000
      ) / 10;

    const overallPassRate =
      Math.round(
        (results.filter((r) => r.overallPass).length / results.length) * 1000
      ) / 10;

    const avgLatencyMs = Math.round(
      results.reduce((acc, r) => acc + r.latencyMs, 0) / results.length
    );

    const summary: EvalSummary = {
      totalQueries: results.length,
      retrievalHitAtK,
      declineAccuracy,
      groundednessRate,
      overallPassRate,
      avgLatencyMs,
      topK,
      threshold,
      promptVersion,
      llmEnabled,
      results,
    };

    return NextResponse.json(summary);
  } catch (err) {
    console.error("[/api/evaluate POST] Error:", err);
    return NextResponse.json(
      { errorMessage: "Benchmark execution failed unexpectedly." },
      { status: 500 }
    );
  }
}
