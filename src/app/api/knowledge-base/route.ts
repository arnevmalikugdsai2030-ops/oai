import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getVectorIndex, isGeminiConfigured } from "@/lib/rag";

export const runtime = "nodejs";

export async function GET() {
  try {
    const index = getVectorIndex();
    const kbDir = path.join(process.cwd(), "data", "knowledge-base");

    const documents = index.documents.map((doc) => {
      const fullPath = path.join(kbDir, doc.file);
      const preview = fs.existsSync(fullPath)
        ? fs.readFileSync(fullPath, "utf-8").slice(0, 1400)
        : "";
      return {
        ...doc,
        preview,
      };
    });

    return NextResponse.json({
      geminiConfigured: isGeminiConfigured(),
      model: index.model,
      dimension: index.dimension,
      chunkCount: index.chunkCount,
      avgTokens: index.avgTokens,
      synthetic: index.synthetic,
      createdAt: index.createdAt,
      documents,
    });
  } catch (err) {
    console.error("[/api/knowledge-base] Error:", err);
    return NextResponse.json(
      { errorMessage: "Unable to load knowledge base metadata." },
      { status: 500 }
    );
  }
}
