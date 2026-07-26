/**
 * Dependency-free, deterministic embedding model.
 *
 * The original Space tried to load `sentence-transformers/all-MiniLM-L6-v2`
 * *and* an 8B Llama checkpoint inside a free CPU Space, which is what made the
 * container die. Here we use a hashed bag-of-ngrams (TF-IDF-ish) vector that is
 * computed locally, costs nothing, and is good enough for retrieval over a
 * small curated corpus. The public API mirrors an embedding provider, so it can
 * be swapped for a hosted model later.
 */

export const EMBED_DIM = 512;

const PERSIAN_STOPWORDS = new Set([
  "از","به","با","در","که","را","این","آن","و","یا","برای","تا","هم","است","بود","شد",
  "می","های","ها","یک","بر","اما","اگر","چه","کدام","چیست","کجا","کی","چند","هستند",
  "the","a","an","of","in","on","for","and","or","is","are","to","what","which","who",
]);

function normalize(text: string): string {
  return text
    .replace(/[\u064A]/g, "\u06CC") // arabic yeh -> persian yeh
    .replace(/[\u0643]/g, "\u06A9") // arabic kaf -> persian kaf
    .replace(/[\u064B-\u0652\u0640]/g, "") // harakat + tatweel
    .replace(/[\u200c\u200f\u200e]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .toLowerCase()
    .trim();
}

export function tokenize(text: string): string[] {
  return normalize(text)
    .split(/\s+/)
    .filter((t) => t.length > 1 && !PERSIAN_STOPWORDS.has(t));
}

function hash(token: string, seed: number): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % EMBED_DIM;
}

/** L2-normalised hashed term-frequency vector (+ character trigrams). */
export function embed(text: string): number[] {
  const vec = new Array<number>(EMBED_DIM).fill(0);
  const tokens = tokenize(text);

  for (const token of tokens) {
    vec[hash(token, 1)] += 1;
    // character trigrams make the model tolerant to Persian morphology
    for (let i = 0; i + 3 <= token.length; i++) {
      vec[hash(token.slice(i, i + 3), 7)] += 0.35;
    }
  }
  for (let i = 0; i + 1 < tokens.length; i++) {
    vec[hash(`${tokens[i]}_${tokens[i + 1]}`, 13)] += 0.6;
  }

  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  return vec.map((v) => v / norm);
}

export function cosine(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) dot += a[i] * b[i];
  return dot;
}

/** Lexical overlap score, blended with the vector score for robustness. */
export function keywordScore(question: string, content: string): number {
  const q = new Set(tokenize(question));
  if (q.size === 0) return 0;
  const c = tokenize(content);
  if (c.length === 0) return 0;
  const cSet = new Set(c);
  let hits = 0;
  for (const t of q) if (cSet.has(t)) hits += 1;
  return hits / q.size;
}

/** Recursive character text splitter (port of LangChain's behaviour). */
export function splitText(text: string, chunkSize = 900, overlap = 150): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (clean.length <= chunkSize) return clean ? [clean] : [];

  const separators = ["\n\n", "\n", "۔", ".", "،", " "];
  const chunks: string[] = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);
    if (end < clean.length) {
      for (const sep of separators) {
        const idx = clean.lastIndexOf(sep, end);
        if (idx > start + chunkSize * 0.5) {
          end = idx + sep.length;
          break;
        }
      }
    }
    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}
