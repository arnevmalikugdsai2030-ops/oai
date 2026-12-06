import fs from "fs";
import path from "path";
import { getVectorIndex, isGeminiConfigured } from "@/lib/rag";
import type { EvalQuery } from "@/lib/types";
import ConciergePlatformClient from "@/components/ConciergePlatformClient";
import type { KBDocWithPreview } from "@/components/ArchitectureKBSection";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const index = getVectorIndex();
  const geminiConfigured = isGeminiConfigured();

  const kbDir = path.join(process.cwd(), "data", "knowledge-base");
  const documents: KBDocWithPreview[] = index.documents.map((doc) => {
    const filePath = path.join(kbDir, doc.file);
    const preview = fs.existsSync(filePath)
      ? fs.readFileSync(filePath, "utf-8").slice(0, 1400)
      : "";
    return {
      ...doc,
      preview,
    };
  });

  const evalPath = path.join(process.cwd(), "data", "eval_queries.json");
  const evalQueries = JSON.parse(
    fs.readFileSync(evalPath, "utf-8")
  ) as EvalQuery[];

  return (
    <ConciergePlatformClient
      geminiConfigured={geminiConfigured}
      documents={documents}
      chunkCount={index.chunkCount}
      avgTokens={index.avgTokens}
      modelName={index.model}
      dimension={index.dimension}
      evalQueries={evalQueries}
    />
  );
}
