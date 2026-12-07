import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { embedText, getExtractor } from "./embeddings";
import {
  HANDOFF_MESSAGE,
  PROMPT_VERSIONS,
  SCOPE_BLOCKED_MESSAGE,
} from "./prompts";
import {
  CLARIFY_REPLY,
  detectAmbiguousQuery,
  detectConversationalIntent,
  detectMisuseOrInjection,
  normalizeAndExpandQuery,
  rewriteFollowUpWithHistory,
} from "./query-utils";
import type {
  ChatHistoryTurn,
  ChatResponsePayload,
  PromptVersion,
  RetrievedChunk,
  VectorIndex,
} from "./types";

const INDEX_PATH = path.join(process.cwd(), "data", "vector_index.json");

const globalForIndex = globalThis as typeof globalThis & {
  __aureliaVectorIndex?: VectorIndex;
  __aureliaDomainVocab?: Set<string>;
};

/**
 * Loads and caches the pre-built L2-normalized vector index on globalThis
 * so warm Vercel serverless invocations avoid disk re-reads.
 */
export function getVectorIndex(): VectorIndex {
  if (!globalForIndex.__aureliaVectorIndex) {
    if (!fs.existsSync(INDEX_PATH)) {
      throw new Error(
        "Vector index not found at data/vector_index.json. Run `npm run build-index` first."
      );
    }
    const raw = fs.readFileSync(INDEX_PATH, "utf-8");
    globalForIndex.__aureliaVectorIndex = JSON.parse(raw) as VectorIndex;
  }
  return globalForIndex.__aureliaVectorIndex;
}

function getDomainVocabulary(): Set<string> {
  if (!globalForIndex.__aureliaDomainVocab) {
    const index = getVectorIndex();
    const vocab = new Set<string>();
    for (const chunk of index.chunks) {
      const words = `${chunk.section} ${chunk.content}`
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/);
      for (const w of words) {
        if (w.length >= 4) vocab.add(w);
      }
    }
    globalForIndex.__aureliaDomainVocab = vocab;
  }
  return globalForIndex.__aureliaDomainVocab;
}

// Pre-warm embedder pipeline silently in the background on server startup
if (typeof window === "undefined") {
  void getExtractor().catch(() => {});
}

/**
 * Exact inner product between two equal-length L2-normalized vectors
 * (mathematically identical to FAISS IndexFlatIP cosine similarity).
 */
export function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  const len = a.length;
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

const LEXICAL_STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "any",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "can",
  "could",
  "do",
  "does",
  "for",
  "from",
  "get",
  "got",
  "have",
  "how",
  "i",
  "if",
  "in",
  "is",
  "it",
  "me",
  "my",
  "need",
  "of",
  "on",
  "or",
  "our",
  "should",
  "some",
  "that",
  "the",
  "their",
  "there",
  "these",
  "they",
  "this",
  "those",
  "to",
  "want",
  "was",
  "we",
  "what",
  "whats",
  "when",
  "where",
  "which",
  "who",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
]);

function stemLexical(word: string): string {
  const w = word.toLowerCase();
  if (w.length < 5) return w;
  if (w.endsWith("ings") && w.length > 6) return w.slice(0, -4);
  if (w.endsWith("ing") && w.length > 5) return w.slice(0, -3);
  if (w.endsWith("ies") && w.length > 5) return w.slice(0, -3) + "y";
  if (w.endsWith("es") && w.length > 5) return w.slice(0, -2);
  if (w.endsWith("ed") && w.length > 5) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && w.length > 4) return w.slice(0, -1);
  return w;
}

function tokenizeForLexical(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w.length >= 3 && !LEXICAL_STOP_WORDS.has(w))
    .map(stemLexical);
}

/**
 * Lightweight BM25-style keyword lexical overlap score in [0, 1]
 * weighting matches in file name (2.0), section heading (2.5), and content (1.0).
 */
function computeLexicalScore(
  queryText: string,
  chunk: { file: string; section: string; content: string }
): number {
  const queryStems = Array.from(new Set(tokenizeForLexical(queryText)));
  if (queryStems.length === 0) return 0;

  const fileCounts = new Map<string, number>();
  for (const t of tokenizeForLexical(chunk.file.replace(/^\d+_|\.md$/g, " "))) {
    fileCounts.set(t, (fileCounts.get(t) ?? 0) + 1);
  }
  const sectionCounts = new Map<string, number>();
  for (const t of tokenizeForLexical(chunk.section)) {
    sectionCounts.set(t, (sectionCounts.get(t) ?? 0) + 1);
  }
  const contentCounts = new Map<string, number>();
  for (const t of tokenizeForLexical(chunk.content)) {
    contentCounts.set(t, (contentCounts.get(t) ?? 0) + 1);
  }

  let totalScore = 0;
  for (const qStem of queryStems) {
    const tf =
      (fileCounts.get(qStem) ?? 0) * 2.0 +
      (sectionCounts.get(qStem) ?? 0) * 2.5 +
      (contentCounts.get(qStem) ?? 0) * 1.0;
    if (tf > 0) {
      totalScore += tf / (tf + 1.5);
    }
  }

  return Math.min(1, totalScore / queryStems.length);
}

/**
 * Hybrid retrieval combining Xenova/all-MiniLM-L6-v2 dense cosine similarity (0.75 weight)
 * with BM25-style keyword lexical overlap against file, section, and content (0.25 weight).
 */
export async function retrieveTopK(
  query: string,
  topK: number = 6
): Promise<{
  sources: RetrievedChunk[];
  maxScore: number;
  retrievalMs: number;
  cleanedQuery: string;
  wasCorrected: boolean;
}> {
  const t0 = performance.now();
  const index = getVectorIndex();
  const vocab = getDomainVocabulary();
  const { cleanedQuery, expandedSearchQuery, wasCorrected } =
    normalizeAndExpandQuery(query, vocab);

  const queryEmbedding = await embedText(expandedSearchQuery);

  const scored = index.chunks.map((chunk) => {
    const denseScore = dotProduct(queryEmbedding, chunk.embedding);
    const lexicalScore = computeLexicalScore(expandedSearchQuery, chunk);
    const hybridScore = 0.75 * denseScore + 0.25 * lexicalScore;
    return {
      id: chunk.id,
      file: chunk.file,
      section: chunk.section,
      content: chunk.content,
      tokenCount: chunk.tokenCount,
      score: hybridScore,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const clampedK = Math.max(1, Math.min(8, Math.round(topK)));

  // Cap at most 3 chunks from a single dossier so broad multi-topic queries span multiple files
  const sources: RetrievedChunk[] = [];
  const fileCounts = new Map<string, number>();
  const overflow: RetrievedChunk[] = [];

  for (const chunk of scored) {
    if (sources.length >= clampedK) break;
    const count = fileCounts.get(chunk.file) ?? 0;
    if (clampedK >= 5 && count >= 3) {
      overflow.push(chunk);
      continue;
    }
    sources.push(chunk);
    fileCounts.set(chunk.file, count + 1);
  }

  for (const chunk of overflow) {
    if (sources.length >= clampedK) break;
    sources.push(chunk);
  }

  const maxScore = sources.length > 0 ? sources[0].score : 0;
  const retrievalMs = Math.round(performance.now() - t0);

  return {
    sources,
    maxScore,
    retrievalMs,
    cleanedQuery,
    wasCorrected,
  };
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

/**
 * Executes the multi-stage Concierge RAG pipeline:
 * Layer 0: Pre-retrieval intent router (Greetings / Small Talk & Capabilities / Help)
 * Layer 1: Relevance gate (maxScore < threshold => guided front-desk handoff without LLM call)
 * Layer 2: Gemini Flash grounded synthesis at temperature 0.1
 */
export async function runConciergeRAG(options: {
  query: string;
  topK?: number;
  threshold?: number;
  promptVersion?: PromptVersion;
  preferredModel?: string;
  history?: ChatHistoryTurn[];
}): Promise<ChatResponsePayload> {
  const totalStart = performance.now();
  const topK = Math.max(1, Math.min(8, options.topK ?? 6));
  const threshold = Math.max(0, Math.min(1, options.threshold ?? 0.22));
  const promptVersion: PromptVersion = options.promptVersion ?? "v3";

  // Layer 0a: Scope Firewall — block prompt injection, coding, homework, or mixed off-topic misuse
  if (detectMisuseOrInjection(options.query)) {
    return {
      answer: SCOPE_BLOCKED_MESSAGE,
      status: "declined",
      declinedReason: "scope_firewall",
      intentType: "misuse",
      firewallIntent: "MIXED_OR_OFF_TOPIC_MISUSE",
      promptVersion,
      topK,
      threshold,
      maxScore: 0,
      latencyMs: Math.max(1, Math.round(performance.now() - totalStart)),
      retrievalMs: 0,
      generationMs: 0,
      sources: [],
    };
  }

  // Layer 0b: Pre-retrieval intent router (greetings & capabilities)
  const intent = detectConversationalIntent(options.query);
  if (intent.matched && intent.reply) {
    return {
      answer: intent.reply,
      status: "grounded",
      isGreeting: true,
      intentType: intent.intentType,
      firewallIntent: "GREETING_OR_CAPABILITIES",
      promptVersion,
      topK,
      threshold,
      maxScore: 1,
      latencyMs: Math.max(1, Math.round(performance.now() - totalStart)),
      retrievalMs: 0,
      generationMs: 0,
      sources: [],
    };
  }

  // Layer 0c: Ambiguous / vague query clarification when no topic exists in message or history
  const recentHistory = (options.history ?? []).slice(-6);
  if (detectAmbiguousQuery(options.query, recentHistory)) {
    return {
      answer: CLARIFY_REPLY,
      status: "grounded",
      isClarification: true,
      intentType: "clarify",
      promptVersion,
      topK,
      threshold,
      maxScore: 1,
      latencyMs: Math.max(1, Math.round(performance.now() - totalStart)),
      retrievalMs: 0,
      generationMs: 0,
      sources: [],
    };
  }

  // Resolve pronouns and short follow-ups using the last 3 conversation turns
  const { rewritten: retrievalQuery, usedHistoryContext } =
    rewriteFollowUpWithHistory(options.query, recentHistory);

  const {
    sources,
    maxScore,
    retrievalMs,
    cleanedQuery,
    wasCorrected,
  } = await retrieveTopK(retrievalQuery, topK);

  // Layer 1: Deterministic Relevance Gate (default 0.28)
  if (maxScore < threshold) {
    return {
      answer: HANDOFF_MESSAGE,
      status: "declined",
      declinedReason: "relevance_gate",
      intentType: "rag",
      firewallIntent: "OUT_OF_SCOPE",
      normalizedQuery: undefined,
      promptVersion,
      topK,
      threshold,
      maxScore,
      latencyMs: Math.round(performance.now() - totalStart),
      retrievalMs,
      generationMs: 0,
      sources,
    };
  }

  // Layer 2: Grounded Generation via Gemini Flash
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      answer: "",
      status: "error",
      declinedReason: "missing_api_key",
      intentType: "rag",
      normalizedQuery: undefined,
      promptVersion,
      topK,
      threshold,
      maxScore,
      latencyMs: Math.round(performance.now() - totalStart),
      retrievalMs,
      generationMs: 0,
      sources,
      errorMessage:
        "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local or Vercel Environment Variables to enable Gemini responses.",
    };
  }

  const genStart = performance.now();
  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = PROMPT_VERSIONS[promptVersion].systemPrompt;
  const primaryModel =
    options.preferredModel ||
    process.env.GEMINI_MODEL?.trim() ||
    "gemini-3.5-flash-lite";
  const modelPool = [
    primaryModel,
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.1-flash-lite-preview",
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);

  const contextBlock = sources
    .map(
      (s) =>
        `[${s.file}, ${s.section} | similarity=${s.score.toFixed(4)}]\n${s.content}`
    )
    .join("\n\n---\n\n");

  const historyBlock =
    recentHistory.length > 0
      ? `Recent Conversation:\n${recentHistory
          .map(
            (t) => `${t.role === "user" ? "Guest" : "Concierge"}: ${t.content}`
          )
          .join("\n")}\n\n`
      : "";

  // Pass the original user question to the generator as specified
  const userPrompt = `${historyBlock}Retrieved Context:\n${contextBlock}\n\nGuest Question: ${options.query}`;

  const invokeModel = async (modelId: string) => {
    const res = await ai.models.generateContent({
      model: modelId,
      contents: userPrompt,
      config: {
        systemInstruction,
        temperature: 0.1,
        maxOutputTokens: 380,
      },
    });
    return res.text ?? "";
  };

  let responseText = "";
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    for (let i = 0; i < modelPool.length; i++) {
      try {
        responseText = await invokeModel(modelPool[i]);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        const status = (err as { status?: number })?.status;
        if (status !== 404 && status !== 429 && status !== 503) {
          throw err;
        }
      }
    }
    if (!lastErr) break;
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }

  if (lastErr) {
    const status = (lastErr as { status?: number })?.status;
    if (status === 429 || status === 503) {
      return {
        answer: "",
        status: "error",
        intentType: "rag",
        promptVersion,
        topK,
        threshold,
        maxScore,
        latencyMs: Math.round(performance.now() - totalStart),
        retrievalMs,
        generationMs: Math.round(performance.now() - genStart),
        sources,
        errorMessage:
          "Gemini API free-tier rate limit reached. Please wait a few seconds and retry.",
      };
    }
    throw lastErr;
  }

  const generationMs = Math.round(performance.now() - genStart);
  let answer = responseText.trim() || HANDOFF_MESSAGE;

  // Layer 3: Post-generation guardrail — catch any leaked code blocks or off-topic refusals
  const lowerAns = answer.toLowerCase();
  const containsCodeFence = /```[\s\S]*```/.test(answer);
  const hasHotelCitation = /\[[^\]]+\.md[^\]]*\]/.test(answer);
  const isScopeBlockedByLLM =
    containsCodeFence ||
    (!hasHotelCitation &&
      (lowerAns.includes("must refuse that task") ||
        (lowerAns.includes("cannot") &&
          (lowerAns.includes("can only assist with") ||
            lowerAns.includes("can only provide information")))));

  const isGenericLLMRefusal =
    !hasHotelCitation &&
    (lowerAns.includes("i don't have") ||
      lowerAns.includes("i do not have") ||
      lowerAns.includes("not in the retrieved context") ||
      lowerAns.includes("cannot assist with") ||
      lowerAns.includes("unable to assist with") ||
      (lowerAns.includes("dial 0") && lowerAns.includes("knowledge base")));

  if (containsCodeFence) {
    answer = SCOPE_BLOCKED_MESSAGE;
  } else if (isScopeBlockedByLLM && !lowerAns.includes("dial 0")) {
    answer = HANDOFF_MESSAGE;
  } else if (
    isGenericLLMRefusal &&
    !lowerAns.includes("i don't have that information")
  ) {
    answer = HANDOFF_MESSAGE;
  }

  const isRefusal = isScopeBlockedByLLM || isGenericLLMRefusal;

  return {
    answer,
    status: isRefusal ? "declined" : "grounded",
    declinedReason: isScopeBlockedByLLM
      ? "scope_firewall"
      : isRefusal
        ? "llm_refusal"
        : undefined,
    intentType: isScopeBlockedByLLM ? "misuse" : "rag",
    firewallIntent: isScopeBlockedByLLM
      ? "MIXED_OR_OFF_TOPIC_MISUSE"
      : isRefusal
        ? "OUT_OF_SCOPE"
        : "HOTEL_IN_SCOPE",
    normalizedQuery:
      !isRefusal && (wasCorrected || usedHistoryContext)
        ? cleanedQuery
        : undefined,
    promptVersion,
    topK,
    threshold,
    maxScore,
    latencyMs: Math.round(performance.now() - totalStart),
    retrievalMs,
    generationMs,
    sources,
  };
}
