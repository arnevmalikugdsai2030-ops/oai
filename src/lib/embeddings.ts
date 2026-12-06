import path from "path";
import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/all-MiniLM-L6-v2";

// Configure writable cache directory for both local Node and Vercel Serverless (/tmp)
const cacheDir =
  process.env.HF_CACHE_DIR ||
  (process.env.VERCEL
    ? "/tmp/hf-cache"
    : path.join(process.cwd(), ".cache", "huggingface"));

env.cacheDir = cacheDir;
env.allowLocalModels = true;

const globalForHf = globalThis as typeof globalThis & {
  __aureliaExtractorPromise?: Promise<FeatureExtractionPipeline>;
};

/**
 * Lazily initializes and caches the Xenova/all-MiniLM-L6-v2 feature-extraction pipeline
 * on globalThis so warm serverless invocations never reload the ONNX model.
 */
export async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!globalForHf.__aureliaExtractorPromise) {
    globalForHf.__aureliaExtractorPromise = (async () => {
      const extractor = await pipeline("feature-extraction", MODEL_ID, {
        dtype: "q8",
      });
      return extractor;
    })();
  }
  return globalForHf.__aureliaExtractorPromise;
}

/**
 * Explicit L2 normalization for guaranteed unit-length embeddings (FAISS IndexFlatIP equivalence).
 */
export function l2Normalize(vec: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return vec;
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = vec[i] / norm;
  }
  return out;
}

/**
 * Generates a 384-dimensional L2-normalized embedding for the given text.
 */
export async function embedText(text: string): Promise<number[]> {
  const extractor = await getExtractor();
  const output = await extractor(text, { pooling: "mean", normalize: true });
  const raw = Array.from(output.data as Float32Array);
  return l2Normalize(raw);
}
