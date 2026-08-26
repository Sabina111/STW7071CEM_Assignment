/**
 * A small, dependency-free TF-IDF vectorizer (the same maths as
 * sklearn.feature_extraction.text.TfidfVectorizer with its defaults:
 * smooth IDF, sublinear-free raw term counts, L2-normalised output vectors).
 * Dense arrays are fine here — the vocabulary is capped (maxFeatures) and the
 * corpus is a few hundred documents, so this comfortably runs client-side.
 */
import { preprocess } from './preprocess';

export interface TfidfModel {
  vocabulary: string[]; // index -> term
  idf: number[]; // index -> idf weight, aligned with `vocabulary`
  vectors: number[][]; // one L2-normalised TF-IDF vector per fitted document
}

export function fitTfidf(documents: string[], opts: { maxFeatures?: number; minDf?: number } = {}): TfidfModel {
  const maxFeatures = opts.maxFeatures ?? 400;
  const minDf = opts.minDf ?? 2;

  const tokenized = documents.map((d) => preprocess(d).tokens);
  const n = tokenized.length;

  // Document frequency per term.
  const df = new Map<string, number>();
  for (const tokens of tokenized) {
    for (const term of new Set(tokens)) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  // Drop terms that are too rare (likely noise) or appear in almost every
  // document (uninformative for telling categories apart), then keep the
  // most frequent remaining terms up to maxFeatures — mirrors sklearn's
  // max_df / max_features behaviour.
  const maxDf = Math.ceil(n * 0.85);
  const vocabulary = [...df.entries()]
    .filter(([, count]) => count >= minDf && count <= maxDf)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxFeatures)
    .map(([term]) => term)
    .sort(); // stable, alphabetical index order

  const termIndex = new Map(vocabulary.map((t, i) => [t, i]));

  // Smoothed IDF: log((1+n)/(1+df)) + 1 — always positive, never zero.
  const idf = vocabulary.map((term) => Math.log((1 + n) / (1 + (df.get(term) || 0))) + 1);

  const vectors = tokenized.map((tokens) => vectorizeTokens(tokens, termIndex, idf));

  return { vocabulary, idf, vectors };
}

function vectorizeTokens(tokens: string[], termIndex: Map<string, number>, idf: number[]): number[] {
  const vec = new Array(idf.length).fill(0);
  for (const term of tokens) {
    const idx = termIndex.get(term);
    if (idx !== undefined) vec[idx] += 1; // raw term frequency
  }
  for (let i = 0; i < vec.length; i++) vec[i] *= idf[i];
  return l2Normalize(vec);
}

export function vectorize(model: TfidfModel, text: string): number[] {
  const termIndex = new Map(model.vocabulary.map((t, i) => [t, i]));
  const { tokens } = preprocess(text);
  return vectorizeTokens(tokens, termIndex, model.idf);
}

function l2Normalize(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
