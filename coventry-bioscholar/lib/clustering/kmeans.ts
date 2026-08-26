/**
 * Plain Lloyd's-algorithm K-Means with k-means++ seeding, run on L2-normalised
 * TF-IDF vectors. Because every vector has unit length, squared Euclidean
 * distance ranks identically to cosine similarity (||a-b||^2 = 2 - 2*cos(a,b)),
 * so minimising Euclidean distance here is equivalent to maximising cosine
 * similarity to the assigned centroid — the standard "spherical k-means"
 * trick for text data.
 *
 * Seeded PRNG (not Math.random) so the clustering is reproducible across
 * page loads/builds instead of silently reshuffling on every visit.
 */

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function squaredDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return sum;
}

function meanVector(vectors: number[][], dims: number): number[] {
  const mean = new Array(dims).fill(0);
  for (const v of vectors) {
    for (let i = 0; i < dims; i++) mean[i] += v[i];
  }
  for (let i = 0; i < dims; i++) mean[i] /= vectors.length || 1;
  return mean;
}

function kmeansPlusPlusInit(vectors: number[][], k: number, rng: () => number): number[][] {
  const centroids: number[][] = [];
  const first = vectors[Math.floor(rng() * vectors.length)];
  centroids.push(first);

  while (centroids.length < k) {
    const distances = vectors.map((v) => Math.min(...centroids.map((c) => squaredDistance(v, c))));
    const total = distances.reduce((s, d) => s + d, 0);
    if (total === 0) {
      // All remaining points coincide with existing centroids — just pick
      // an arbitrary unused point to keep k distinct starting centroids.
      centroids.push(vectors[Math.floor(rng() * vectors.length)]);
      continue;
    }
    let threshold = rng() * total;
    let chosen = vectors[0];
    for (let i = 0; i < vectors.length; i++) {
      threshold -= distances[i];
      if (threshold <= 0) {
        chosen = vectors[i];
        break;
      }
    }
    centroids.push(chosen);
  }
  return centroids.map((c) => [...c]);
}

export interface KMeansResult {
  assignments: number[]; // cluster id per input vector
  centroids: number[][];
  inertia: number; // sum of squared distances to assigned centroid (lower = tighter)
  iterations: number;
}

function runOnce(vectors: number[][], k: number, dims: number, seed: number, maxIter: number): KMeansResult {
  const rng = mulberry32(seed);
  let centroids = kmeansPlusPlusInit(vectors, k, rng);
  let assignments = new Array(vectors.length).fill(-1);
  let iterations = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    let changed = false;
    const nextAssignments = vectors.map((v) => {
      let best = 0;
      let bestDist = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const d = squaredDistance(v, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      return best;
    });

    for (let i = 0; i < nextAssignments.length; i++) {
      if (nextAssignments[i] !== assignments[i]) changed = true;
    }
    assignments = nextAssignments;
    if (!changed && iter > 0) break;

    const nextCentroids: number[][] = [];
    for (let c = 0; c < k; c++) {
      const members = vectors.filter((_, i) => assignments[i] === c);
      nextCentroids.push(members.length ? meanVector(members, dims) : centroids[c]);
    }
    centroids = nextCentroids;
  }

  const inertia = vectors.reduce((sum, v, i) => sum + squaredDistance(v, centroids[assignments[i]]), 0);
  return { assignments, centroids, inertia, iterations };
}

export function kmeans(
  vectors: number[][],
  k: number,
  opts: { seed?: number; maxIter?: number; restarts?: number } = {}
): KMeansResult {
  const dims = vectors[0]?.length ?? 0;
  const seed = opts.seed ?? 42;
  const maxIter = opts.maxIter ?? 100;
  const restarts = opts.restarts ?? 8;

  let best: KMeansResult | null = null;
  for (let r = 0; r < restarts; r++) {
    const result = runOnce(vectors, k, dims, seed + r * 1013, maxIter);
    if (!best || result.inertia < best.inertia) best = result;
  }
  return best!;
}
