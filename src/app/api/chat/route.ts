import { NextRequest, NextResponse } from "next/server";
import { runConciergeRAG } from "@/lib/rag";
import type { ChatHistoryTurn, PromptVersion } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = typeof body?.query === "string" ? body.query.trim() : "";

    if (!query) {
      return NextResponse.json(
        { errorMessage: "Please enter a guest inquiry." },
        { status: 400 }
      );
    }

    if (query.length > 500) {
      return NextResponse.json(
        { errorMessage: "Please keep your inquiry under 500 characters." },
        { status: 400 }
      );
    }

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

    const history: ChatHistoryTurn[] = Array.isArray(body?.history)
      ? body.history
          .filter(
            (item: unknown): item is ChatHistoryTurn =>
              Boolean(item) &&
              typeof item === "object" &&
              ((item as ChatHistoryTurn).role === "user" ||
                (item as ChatHistoryTurn).role === "assistant") &&
              typeof (item as ChatHistoryTurn).content === "string"
          )
          .slice(-6)
      : [];

    const result = await runConciergeRAG({
      query,
      topK,
      threshold,
      promptVersion,
      history,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[/api/chat] Error:", err);
    return NextResponse.json(
      {
        status: "error",
        answer: "",
        errorMessage:
          "The Concierge inference service encountered an unexpected interruption. Please retry in a moment.",
      },
      { status: 500 }
    );
  }
}
