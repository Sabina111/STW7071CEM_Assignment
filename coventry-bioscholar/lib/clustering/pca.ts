/**
 * 2D PCA via power iteration + deflation — used ONLY to lay points out for
 * the scatter-plot visualisation. The actual clustering (kmeans.ts) runs on
 * the full-dimensional TF-IDF vectors; PCA never touches that result, it
 * just gives the already-clustered points x/y coordinates to be drawn at.
 */

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function subtractMean(vectors: number[][]): { centered: number[][]; mean: number[] } {
  const dims = vectors[0].length;
  const mean = new Array(dims).fill(0);
  for (const v of vectors) for (let i = 0; i < dims; i++) mean[i] += v[i];
  for (let i = 0; i < dims; i++) mean[i] /= vectors.length;
  const centered = vectors.map((v) => v.map((x, i) => x - mean[i]));
  return { centered, mean };
}

function covarianceMatrix(centered: number[][], dims: number): number[][] {
  const n = centered.length;
  const cov: number[][] = Array.from({ length: dims }, () => new Array(dims).fill(0));
  for (const v of centered) {
    for (let i = 0; i < dims; i++) {
      if (v[i] === 0) continue;
      for (let j = i; j < dims; j++) {
        cov[i][j] += v[i] * v[j];
      }
    }
  }
  for (let i = 0; i < dims; i++) {
    for (let j = i; j < dims; j++) {
      cov[i][j] /= n;
      cov[j][i] = cov[i][j];
    }
  }
  return cov;
}

function matVec(m: number[][], v: number[]): number[] {
  return m.map((row) => dot(row, v));
}

function normalize(v: number[]): number[] {
  const norm = Math.sqrt(dot(v, v));
  if (norm === 0) return v;
  return v.map((x) => x / norm);
}

function powerIteration(matrix: number[][], dims: number, seedVec: number[], iterations = 100): number[] {
  let v = normalize(seedVec);
  for (let it = 0; it < iterations; it++) {
    v = normalize(matVec(matrix, v));
  }
  return v;
}

export function pca2D(vectors: number[][]): number[][] {
  if (vectors.length === 0) return [];
  const dims = vectors[0].length;
  const { centered } = subtractMean(vectors);
  const cov = covarianceMatrix(centered, dims);

  // Deterministic seed vectors (rather than Math.random) so the projection
  // is stable across reloads/builds.
  const seed1 = Array.from({ length: dims }, (_, i) => Math.sin(i + 1));
  const pc1 = powerIteration(cov, dims, seed1);
  const eigenvalue1 = dot(pc1, matVec(cov, pc1));

  // Deflate: remove the first principal component's contribution, then
  // repeat power iteration to find the second.
  const deflated = cov.map((row, i) => row.map((val, j) => val - eigenvalue1 * pc1[i] * pc1[j]));
  const seed2 = Array.from({ length: dims }, (_, i) => Math.cos(i + 1));
  const pc2 = powerIteration(deflated, dims, seed2);

  return centered.map((v) => [dot(v, pc1), dot(v, pc2)]);
}
