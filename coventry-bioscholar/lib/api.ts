/**
 * API abstraction layer.
 *
 * NEXT_PUBLIC_USE_MOCK_DATA=true (default)  -> serve lib/mockData.ts locally, no network calls.
 * NEXT_PUBLIC_USE_MOCK_DATA=false           -> call NEXT_PUBLIC_API_URL (the Python backend).
 *
 * The frontend does not implement search ranking or document clustering itself —
 * in "live" mode it only calls out to the backend and normalises the response
 * shape via normalizePublication() (see lib/normalize.ts), which also tolerates
 * the raw crawler CSV shape (semicolon-joined `authors` string, `url`,
 * `author_profile_urls`, a generic `type` of "Research output:") so this layer
 * keeps working even if the backend echoes crawler rows more or less as-is.
 */
import { MOCK_PUBLICATIONS } from './mockData';
import { normalizePublication } from './normalize';
import type { AuthorProfile, ClusterPrediction, Publication, SearchFilters, SearchResponse } from './types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_DATA !== 'false';
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const MOCK_LATENCY_MS = 350;

function delay<T>(value: T, ms = MOCK_LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

function matchesQuery(pub: Publication, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  const haystack = [
    pub.title,
    pub.abstract || '',
    pub.journal || '',
    pub.authors.map((a) => a.name).join(' '),
    (pub.keywords || []).join(' '),
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(needle);
}

function applyFilters(results: Publication[], query: string, filters: SearchFilters): Publication[] {
  let out = results.filter((p) => matchesQuery(p, query));

  if (filters.year) {
    const from = Number(filters.year);
    if (Number.isFinite(from)) out = out.filter((p) => p.year >= from);
  }
  if (filters.type && filters.type !== 'all') {
    out = out.filter((p) => p.type === filters.type);
  }

  const sort = filters.sort || 'relevance';
  if (sort === 'newest') {
    out = [...out].sort((a, b) => b.year - a.year);
  } else if (sort === 'cited') {
    out = [...out].sort((a, b) => (b.citations || 0) - (a.citations || 0));
  }
  // 'relevance' keeps natural corpus order for the mock set — a real backend
  // is expected to already return results ranked by relevance.

  return out;
}

export async function searchPublications(query: string, filters: SearchFilters = {}): Promise<SearchResponse> {
  if (USE_MOCK) {
    const results = applyFilters(MOCK_PUBLICATIONS, query.trim(), filters);
    return delay({ query, total: results.length, results });
  }

  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (filters.year) params.set('year', filters.year);
  if (filters.type) params.set('type', filters.type);
  if (filters.sort) params.set('sort', filters.sort);

  const res = await fetch(`${API_URL}/search?${params.toString()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Search request failed (${res.status})`);
  const data = await res.json();
  const results = (data.results || []).map(normalizePublication);
  return { query: data.query ?? query, total: data.total ?? results.length, results };
}

export async function getPublicationById(id: string): Promise<Publication | null> {
  if (USE_MOCK) {
    const found = MOCK_PUBLICATIONS.find((p) => p.id === id) || null;
    return delay(found);
  }

  const res = await fetch(`${API_URL}/publications/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Publication request failed (${res.status})`);
  const data = await res.json();
  return normalizePublication(data);
}

export async function getAuthorById(id: string): Promise<AuthorProfile | null> {
  if (USE_MOCK) {
    const publications = MOCK_PUBLICATIONS.filter((p) => p.authors.some((a) => a.id === id));
    if (!publications.length) return delay(null);
    const match = publications[0].authors.find((a) => a.id === id)!;
    return delay({ ...match, publications });
  }

  const res = await fetch(`${API_URL}/authors/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Author request failed (${res.status})`);
  const data = await res.json();
  return {
    id: data.id || id,
    name: data.name,
    profileUrl: data.profileUrl,
    department: data.department,
    publications: (data.publications || []).map(normalizePublication),
  };
}

// Mirrors the 3 categories and seed_topic_list keywords from Task2_Kmeans.ipynb
// (minus a couple of overly-short substrings like "mp" that would false-match
// unrelated words such as "company" or "impact" under simple substring search).
const MOCK_CLUSTERS = [
  {
    label: 'Economics',
    keywords: ['economy', 'inflation', 'interest rate', 'gdp', 'recession', 'stock market', 'unemployment', 'cost of living', 'bank'],
  },
  {
    label: 'Entertainment',
    keywords: ['movie', 'film', 'celebrity', 'music', 'album', 'netflix', 'award', 'box office', 'tv series'],
  },
  {
    label: 'Politics',
    keywords: ['parliament', 'election', 'prime minister', 'westminster', 'labour party', 'conservative party', 'opposition', 'shadow cabinet', 'constituency', 'downing street', 'manifesto'],
  },
];

export async function predictCluster(text: string): Promise<ClusterPrediction> {
  if (USE_MOCK) {
    const needle = text.toLowerCase();
    let best = MOCK_CLUSTERS[MOCK_CLUSTERS.length - 1];
    let bestScore = -1;
    for (const cluster of MOCK_CLUSTERS) {
      const score = cluster.keywords.filter((k) => needle.includes(k)).length;
      if (score > bestScore) {
        bestScore = score;
        best = cluster;
      }
    }
    // No keyword matched at all (e.g. a bare URL, or text outside these 3
    // topics) — say so with a low score instead of a misleadingly confident
    // guess for a category that was really just picked by array order.
    const confidence =
      bestScore === 0 ? 0.4 + Math.random() * 0.15 : Math.min(0.97, 0.65 + bestScore * 0.09 + Math.random() * 0.08);
    return delay({ cluster: best.label, confidence: Math.round(confidence * 100) / 100 }, 550);
  }

  const res = await fetch(`${API_URL}/classify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`Classification request failed (${res.status})`);
  return res.json();
}
