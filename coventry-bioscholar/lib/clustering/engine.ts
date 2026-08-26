/**
 * Orchestrates the real Task 2 pipeline entirely client-side:
 *   Documents -> Preprocessing -> TF-IDF -> K-Means (k=6, over-clustered) ->
 *   majority-vote cluster-to-category mapping -> cosine similarity ->
 *   new-document prediction.
 *
 * K is deliberately 6, not 3: with exactly 3 clusters, K-Means merged most
 * of Entertainment into the same cluster as Politics (they share enough
 * general-news vocabulary that TF-IDF alone couldn't tell them apart), which
 * made the "Politics" centroid partly built out of Entertainment documents —
 * e.g. every Netflix-related article ended up there, so querying "netflix"
 * scored higher against Politics than Entertainment. Over-clustering to 6
 * gives K-Means room to carve out a cleaner Entertainment cluster, and
 * multiple raw clusters are allowed to map to the same category (majority
 * vote per cluster, then their centroids are averaged together) — the same
 * fix, and the same reasoning, Task2_Kmeans.ipynb documents for the
 * Politics/Economics collision it hit with its own real BERTopic pipeline.
 *
 * Nothing here is hard-coded: the model (vocabulary, cluster assignments,
 * centroids, accuracy, 2D layout) is computed once, lazily, from the real
 * corpus in corpus.ts, then cached in memory for the rest of the session.
 * This file is self-contained (no dependency on lib/api.ts) so the rest of
 * the site is untouched by this feature.
 */
import { RAW_NEWS_CORPUS } from './corpus';
import { preprocess } from './preprocess';
import { fitTfidf, vectorize, cosineSimilarity, type TfidfModel } from './tfidf';
import { kmeans } from './kmeans';
import { pca2D } from './pca';

export type Category = 'Economics' | 'Entertainment' | 'Politics';
export const CATEGORIES: Category[] = ['Economics', 'Entertainment', 'Politics'];
const N_CLUSTERS = 6;

export interface ClusterPoint {
  x: number;
  y: number;
  trueCategory: Category;
  predictedCategory: Category;
  correct: boolean;
}

export interface ClusteringModelSummary {
  totalDocs: number;
  categoryCounts: Record<Category, number>;
  vocabSize: number;
  clusterSizes: number[]; // indexed by raw k-means cluster id (0..N_CLUSTERS-1)
  clusterToCategory: Record<number, Category>;
  accuracy: number; // fraction of documents whose mapped cluster matches their true category
  topTermsByCategory: Record<Category, string[]>;
  points: ClusterPoint[]; // 2D PCA layout for the scatter visualisation
  examplePreprocessing: { raw: string; cleaned: string; tokens: string[] };
  sourcesNote: string;
}

export interface ClassificationResult {
  scores: Record<Category, number>; // cosine similarity to each category's centroid
  predicted: Category;
  method: 'tfidf-kmeans' | 'keyword-fallback';
  matchedVocabTerms: number; // how many of the input's words are in the model's vocabulary
}

interface ModelState {
  tfidf: TfidfModel;
  centroids: Record<Category, number[]>;
  summary: ClusteringModelSummary;
}

let cached: ModelState | null = null;

function buildModel(): ModelState {
  const texts = RAW_NEWS_CORPUS.map((d) => d.text);
  const trueCategories = RAW_NEWS_CORPUS.map((d) => d.category);
  const dims = 400; // matches fitTfidf's maxFeatures below, used for centroid averaging

  const tfidf = fitTfidf(texts, { maxFeatures: dims, minDf: 3 });
  const { assignments, centroids: rawCentroids } = kmeans(tfidf.vectors, N_CLUSTERS, { seed: 42, restarts: 8 });

  // Majority vote per cluster (not a bijective 1-to-1 assignment) — with
  // N_CLUSTERS > 3, several raw clusters legitimately end up dominated by
  // the same category, exactly like Task2_Kmeans.ipynb's own §8 mapping.
  const clusterSizes: number[] = new Array(N_CLUSTERS).fill(0);
  const clusterToCategory: Record<number, Category> = {};
  for (let clusterId = 0; clusterId < N_CLUSTERS; clusterId++) {
    const memberIdxs = assignments.reduce<number[]>((acc, c, i) => (c === clusterId ? [...acc, i] : acc), []);
    clusterSizes[clusterId] = memberIdxs.length;
    const counts: Record<Category, number> = { Economics: 0, Entertainment: 0, Politics: 0 };
    memberIdxs.forEach((i) => counts[trueCategories[i]]++);
    clusterToCategory[clusterId] = CATEGORIES.reduce((best, c) => (counts[c] > counts[best] ? c : best), CATEGORIES[0]);
  }

  const predictedCategories = assignments.map((c) => clusterToCategory[c]);
  const correctCount = predictedCategories.filter((p, i) => p === trueCategories[i]).length;
  const accuracy = correctCount / texts.length;

  // Each category's centroid = the mean of the (possibly several) raw
  // K-Means centroids mapped to it. This is what fixes the netflix/Politics
  // collision: the cluster genuinely dominated by Entertainment content now
  // contributes to the Entertainment centroid, not Politics.
  const centroidGroups: Record<Category, number[][]> = { Economics: [], Entertainment: [], Politics: [] };
  for (let clusterId = 0; clusterId < N_CLUSTERS; clusterId++) {
    centroidGroups[clusterToCategory[clusterId]].push(rawCentroids[clusterId]);
  }
  const centroids = {} as Record<Category, number[]>;
  for (const cat of CATEGORIES) {
    const group = centroidGroups[cat];
    const source = group.length > 0 ? group : [];
    if (source.length > 0) {
      const mean = new Array(dims).fill(0);
      source.forEach((c) => {
        for (let d = 0; d < dims; d++) mean[d] += c[d];
      });
      for (let d = 0; d < dims; d++) mean[d] /= source.length;
      centroids[cat] = mean;
    } else {
      // No cluster ended up dominated by this category (possible with a
      // small, unlucky K-Means run) — fall back to the plain mean of its
      // real documents' vectors instead of leaving it undefined.
      const idxs = trueCategories.reduce<number[]>((acc, c, i) => (c === cat ? [...acc, i] : acc), []);
      const mean = new Array(dims).fill(0);
      idxs.forEach((i) => {
        for (let d = 0; d < dims; d++) mean[d] += tfidf.vectors[i][d];
      });
      for (let d = 0; d < dims; d++) mean[d] /= idxs.length || 1;
      centroids[cat] = mean;
    }
  }

  // Top TF-IDF terms per TRUE category (not per cluster) — always
  // meaningful regardless of how well the unsupervised clustering matched
  // the labels, and directly answers "what does the TF-IDF step see?".
  const topTermsByCategory = {} as Record<Category, string[]>;
  for (const cat of CATEGORIES) {
    const idxs = trueCategories.reduce<number[]>((acc, c, i) => (c === cat ? [...acc, i] : acc), []);
    const mean = new Array(tfidf.vocabulary.length).fill(0);
    for (const i of idxs) for (let d = 0; d < mean.length; d++) mean[d] += tfidf.vectors[i][d];
    for (let d = 0; d < mean.length; d++) mean[d] /= idxs.length || 1;
    topTermsByCategory[cat] = mean
      .map((v, d) => ({ term: tfidf.vocabulary[d], v }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 8)
      .map((x) => x.term);
  }

  const projected = pca2D(tfidf.vectors);
  const points: ClusterPoint[] = projected.map(([x, y], i) => ({
    x,
    y,
    trueCategory: trueCategories[i],
    predictedCategory: predictedCategories[i],
    correct: predictedCategories[i] === trueCategories[i],
  }));

  const categoryCounts = { Economics: 0, Entertainment: 0, Politics: 0 } as Record<Category, number>;
  trueCategories.forEach((c) => categoryCounts[c]++);

  const exampleRaw = texts[0];
  const exampleProcessed = preprocess(exampleRaw);

  const summary: ClusteringModelSummary = {
    totalDocs: texts.length,
    categoryCounts,
    vocabSize: tfidf.vocabulary.length,
    clusterSizes,
    clusterToCategory,
    accuracy,
    topTermsByCategory,
    points,
    examplePreprocessing: {
      raw: exampleRaw.slice(0, 240),
      cleaned: exampleProcessed.cleaned.slice(0, 240),
      tokens: exampleProcessed.tokens.slice(0, 18),
    },
    sourcesNote:
      'Collected via live DuckDuckGo search and full-article-text fetching (see Task2_Kmeans.ipynb). ' +
      'Sourced from public news and reference sites (BBC, Reuters, Wikipedia, and similar UK outlets); ' +
      'content remains the property of its original publishers.',
  };

  return { tfidf, centroids, summary };
}

function getState(): ModelState {
  if (!cached) cached = buildModel();
  return cached;
}

export function getModelSummary(): ClusteringModelSummary {
  return getState().summary;
}

// Kept ONLY as a fallback for input with no TF-IDF vocabulary overlap at all
// (e.g. a bare URL, or text far outside all 3 topics) — never the primary
// method. See classifyDocument() below.
const FALLBACK_KEYWORDS: Record<Category, string[]> = {
  Economics: ['economy', 'inflation', 'interest rate', 'gdp', 'recession', 'stock market', 'unemployment', 'bank'],
  Entertainment: ['movie', 'film', 'celebrity', 'music', 'album', 'netflix', 'award', 'box office'],
  Politics: ['parliament', 'election', 'prime minister', 'westminster', 'labour party', 'conservative party', 'manifesto'],
};

function keywordFallback(text: string): Category {
  const needle = text.toLowerCase();
  let best: Category = 'Economics';
  let bestScore = -1;
  for (const cat of CATEGORIES) {
    const score = FALLBACK_KEYWORDS[cat].filter((k) => needle.includes(k)).length;
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }
  return best;
}

export function classifyDocument(text: string): ClassificationResult {
  const { tfidf, centroids } = getState();
  const vec = vectorize(tfidf, text);
  const matchedVocabTerms = vec.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);

  const scores = {} as Record<Category, number>;
  for (const cat of CATEGORIES) scores[cat] = cosineSimilarity(vec, centroids[cat]);

  const maxScore = Math.max(...CATEGORIES.map((c) => scores[c]));
  let method: ClassificationResult['method'] = 'tfidf-kmeans';
  let predicted = CATEGORIES.reduce((best, c) => (scores[c] > scores[best] ? c : best), CATEGORIES[0]);

  if (maxScore < 0.03) {
    // Essentially zero vocabulary overlap with the fitted TF-IDF model —
    // there is no real signal for cosine similarity to work with, so fall
    // back to the small keyword heuristic rather than reporting a
    // meaningless "closest of three near-zero scores" as if it were solid.
    method = 'keyword-fallback';
    predicted = keywordFallback(text);
  }

  return { scores, predicted, method, matchedVocabTerms };
}
