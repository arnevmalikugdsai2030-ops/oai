export type PromptVersion = "v1" | "v2" | "v3";

export interface KnowledgeChunk {
  id: string;
  file: string;
  section: string;
  content: string;
  tokenCount: number;
  embedding: number[];
}

export interface KnowledgeDocumentMeta {
  file: string;
  documentId: string;
  title: string;
  sectionCount: number;
  chunkCount: number;
  totalTokens: number;
  synthetic: boolean;
}

export interface VectorIndex {
  model: string;
  dimension: number;
  createdAt: string;
  chunkCount: number;
  avgTokens: number;
  synthetic: boolean;
  documents: KnowledgeDocumentMeta[];
  chunks: KnowledgeChunk[];
}

export interface RetrievedChunk {
  id: string;
  file: string;
  section: string;
  content: string;
  tokenCount: number;
  score: number;
}

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export type FirewallIntent =
  | "GREETING_OR_CAPABILITIES"
  | "HOTEL_IN_SCOPE"
  | "MIXED_OR_OFF_TOPIC_MISUSE"
  | "OUT_OF_SCOPE";

export interface ChatResponsePayload {
  answer: string;
  status: "grounded" | "declined" | "error";
  declinedReason?:
    | "relevance_gate"
    | "llm_refusal"
    | "scope_firewall"
    | "missing_api_key";
  isGreeting?: boolean;
  isClarification?: boolean;
  intentType?: "greeting" | "capabilities" | "clarify" | "rag" | "misuse";
  firewallIntent?: FirewallIntent;
  normalizedQuery?: string;
  promptVersion: PromptVersion;
  topK: number;
  threshold: number;
  maxScore: number;
  latencyMs: number;
  retrievalMs: number;
  generationMs: number;
  sources: RetrievedChunk[];
  errorMessage?: string;
}

export interface EvalQuery {
  id: string;
  category: "Direct Fact" | "Two-Part" | "Paraphrase / Typo" | "Out of Scope";
  query: string;
  expectedBehavior: "answer" | "decline";
  expectedSourceFiles: string[];
  expectedKeywords: string[];
  referenceAnswer: string;
}

export interface EvalQueryResult {
  id: string;
  category: EvalQuery["category"];
  query: string;
  expectedBehavior: "answer" | "decline";
  actualStatus: "grounded" | "declined" | "error";
  answer: string;
  maxScore: number;
  topSourceFile: string | null;
  topSourceSection: string | null;
  retrievalHit: boolean;
  declineCorrect: boolean;
  groundedPass: boolean;
  overallPass: boolean;
  latencyMs: number;
  sources: RetrievedChunk[];
}

export interface EvalSummary {
  totalQueries: number;
  retrievalHitAtK: number;
  declineAccuracy: number;
  groundednessRate: number;
  overallPassRate: number;
  avgLatencyMs: number;
  topK: number;
  threshold: number;
  promptVersion: PromptVersion;
  llmEnabled: boolean;
  results: EvalQueryResult[];
}
