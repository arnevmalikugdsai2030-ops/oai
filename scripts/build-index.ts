import fs from "fs";
import path from "path";
import { AutoTokenizer } from "@huggingface/transformers";
import { embedText } from "../src/lib/embeddings";
import type { KnowledgeChunk, KnowledgeDocumentMeta, VectorIndex } from "../src/lib/types";

const MODEL_ID = "Xenova/all-MiniLM-L6-v2";
const KB_DIR = path.join(process.cwd(), "data", "knowledge-base");
const OUT_FILE = path.join(process.cwd(), "data", "vector_index.json");

const TARGET_TOKENS = 220;
const OVERLAP_TOKENS = 40;
const MAX_SAFE_TOKENS = 240; // Strictly below 256-token limit of all-MiniLM-L6-v2

interface ParsedDoc {
  file: string;
  documentId: string;
  title: string;
  sections: Array<{ section: string; body: string }>;
}

function stripFrontmatterAndClean(raw: string): {
  documentId: string;
  cleaned: string;
} {
  let documentId = "HAG-KB";
  let text = raw.replace(/\r\n/g, "\n");

  const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n*/);
  if (fmMatch) {
    const idMatch = fmMatch[1].match(/document_id:\s*(.+)/);
    if (idMatch) documentId = idMatch[1].trim();
    text = text.slice(fmMatch[0].length);
  }

  // Standardize whitespace and time/price formatting cleanly
  text = text
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/(\d{1,2}:\d{2})\s?(am|pm)\b/gi, (_, t, mer) => `${t} ${mer.toUpperCase()}`)
    .trim();

  return { documentId, cleaned: text };
}

function parseMarkdownSections(file: string, raw: string): ParsedDoc {
  const { documentId, cleaned } = stripFrontmatterAndClean(raw);
  const lines = cleaned.split("\n");

  let title = file;
  let currentSection = "Overview";
  let buffer: string[] = [];
  const sections: Array<{ section: string; body: string }> = [];

  for (const line of lines) {
    if (line.startsWith("# ") && title === file) {
      title = line.replace(/^#\s+/, "").trim();
      continue;
    }
    if (line.startsWith("## ") || line.startsWith("### ")) {
      const bodyText = buffer.join("\n").trim();
      if (bodyText.length > 0) {
        sections.push({ section: currentSection, body: bodyText });
      }
      currentSection = line.replace(/^#{2,3}\s+/, "").trim();
      buffer = [];
      continue;
    }
    buffer.push(line);
  }

  const tail = buffer.join("\n").trim();
  if (tail.length > 0) {
    sections.push({ section: currentSection, body: tail });
  }

  return { file, documentId, title, sections };
}

async function countTokens(
  tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>,
  text: string
): Promise<number> {
  const encoded = await tokenizer(text, { add_special_tokens: false });
  return encoded.input_ids.size;
}

/**
 * Splits a section body into overlapping chunks targeting ~220 tokens with 40-token overlap,
 * always remaining strictly under 256 tokens.
 */
async function chunkSection(
  tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>,
  docTitle: string,
  sectionName: string,
  body: string
): Promise<Array<{ content: string; embedInput: string; tokenCount: number }>> {
  const cleanDocTitle = docTitle.replace(/^Hotel Aurelia Grand —\s*/i, "").trim();
  const embedPrefix = `Document: ${cleanDocTitle} | Section: ${sectionName} | Content: `;
  const prefixTokens = await countTokens(tokenizer, embedPrefix);
  const effectiveMax = Math.min(TARGET_TOKENS, MAX_SAFE_TOKENS) - prefixTokens;

  const fullEmbedInput = `${embedPrefix}${body}`;
  const fullTokenCount = await countTokens(tokenizer, fullEmbedInput);
  if (fullTokenCount <= TARGET_TOKENS) {
    return [
      {
        content: `${sectionName}: ${body}`,
        embedInput: fullEmbedInput,
        tokenCount: fullTokenCount,
      },
    ];
  }

  // Split into words/tokens cleanly so we never cut mid-word
  const words = body.split(/\s+/).filter(Boolean);
  const chunks: Array<{ content: string; embedInput: string; tokenCount: number }> = [];

  let startIdx = 0;
  while (startIdx < words.length) {
    let endIdx = startIdx;
    let bestBody = "";
    let bestEmbed = "";
    let bestTokens = 0;

    while (endIdx < words.length) {
      const candidateBody = words.slice(startIdx, endIdx + 1).join(" ");
      const candidateEmbed = `${embedPrefix}${candidateBody}`;
      const tCount = await countTokens(tokenizer, candidateEmbed);
      if (tCount > TARGET_TOKENS && endIdx > startIdx) {
        break;
      }
      bestBody = candidateBody;
      bestEmbed = candidateEmbed;
      bestTokens = tCount;
      endIdx++;
      if (tCount >= effectiveMax + prefixTokens - 6) {
        break;
      }
    }

    if (!bestBody) {
      bestBody = words[startIdx];
      bestEmbed = `${embedPrefix}${bestBody}`;
      bestTokens = await countTokens(tokenizer, bestEmbed);
      endIdx = startIdx + 1;
    }

    chunks.push({
      content: `${sectionName}: ${bestBody}`,
      embedInput: bestEmbed,
      tokenCount: bestTokens,
    });

    if (endIdx >= words.length) break;

    let overlapWords = 0;
    let backIdx = endIdx - 1;
    while (backIdx > startIdx) {
      const overlapSlice = words.slice(backIdx, endIdx).join(" ");
      const ot = await countTokens(tokenizer, overlapSlice);
      if (ot >= OVERLAP_TOKENS) {
        overlapWords = endIdx - backIdx;
        break;
      }
      backIdx--;
    }

    const nextStart = Math.max(startIdx + 1, endIdx - Math.max(overlapWords, 12));
    startIdx = nextStart;
  }

  return chunks;
}

async function main() {
  console.log("Initializing tokenizer & embedding pipeline:", MODEL_ID);
  const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID);

  const files = fs
    .readdirSync(KB_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();

  const allChunks: KnowledgeChunk[] = [];
  const docMetas: KnowledgeDocumentMeta[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(KB_DIR, file), "utf-8");
    const parsed = parseMarkdownSections(file, raw);

    let docChunks = 0;
    let docTokens = 0;

    for (const sec of parsed.sections) {
      const pieces = await chunkSection(
        tokenizer,
        parsed.title,
        sec.section,
        sec.body
      );
      for (let i = 0; i < pieces.length; i++) {
        const piece = pieces[i];
        const id = `${parsed.documentId}-${String(allChunks.length + 1).padStart(3, "0")}`;
        const embedding = await embedText(piece.embedInput);

        allChunks.push({
          id,
          file,
          section: sec.section,
          content: piece.content,
          tokenCount: piece.tokenCount,
          embedding,
        });

        docChunks++;
        docTokens += piece.tokenCount;
      }
    }

    docMetas.push({
      file,
      documentId: parsed.documentId,
      title: parsed.title,
      sectionCount: parsed.sections.length,
      chunkCount: docChunks,
      totalTokens: docTokens,
      synthetic: true,
    });

    console.log(
      `Indexed ${file}: ${parsed.sections.length} sections -> ${docChunks} chunks (${docTokens} tokens)`
    );
  }

  const totalTokens = allChunks.reduce((acc, c) => acc + c.tokenCount, 0);
  const avgTokens = allChunks.length > 0 ? Math.round(totalTokens / allChunks.length) : 0;
  const maxTokens = Math.max(...allChunks.map((c) => c.tokenCount));

  const index: VectorIndex = {
    model: MODEL_ID,
    dimension: allChunks[0]?.embedding.length ?? 384,
    createdAt: new Date().toISOString(),
    chunkCount: allChunks.length,
    avgTokens,
    synthetic: true,
    documents: docMetas,
    chunks: allChunks,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(index, null, 2), "utf-8");
  console.log(`\nWrote ${OUT_FILE}`);
  console.log(
    `Summary: ${files.length} docs, ${index.chunkCount} chunks, avg ${avgTokens} tokens, max ${maxTokens} tokens (limit 256).`
  );
}

main().catch((err) => {
  console.error("Failed to build vector index:", err);
  process.exit(1);
});
