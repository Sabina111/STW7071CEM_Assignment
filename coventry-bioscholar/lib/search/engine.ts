/**
 * Real relevance ranking for Search, replacing a plain substring filter with
 * TF-IDF + cosine similarity — reusing the same vectoriser built for Task 2's
 * clustering (lib/clustering/tfidf.ts), applied here to the 88 real
 * publications instead of the 217 news articles.
 *
 * Field weighting mirrors Task1_Crawler_and_Search.ipynb's real Whoosh
 * schema, which gives the title field a 2.0 boost and leaves authors/
 * abstract/journal/type at the default weight — approximated here by
 * including the title text twice in each document's indexed blob, so title
 * matches contribute roughly double the term frequency of a match found
 * only in the abstract.
 */
import { MOCK_PUBLICATIONS } from '@/lib/mockData';
import { fitTfidf, vectorize, cosineSimilarity, type TfidfModel } from '@/lib/clustering/tfidf';
import type { Publication } from '@/lib/types';

interface SearchIndex {
  tfidf: TfidfModel;
  publications: Publication[];
}

let cached: SearchIndex | null = null;

function buildIndex(): SearchIndex {
  const publications = MOCK_PUBLICATIONS;
  const blobs = publications.map((p) => {
    const authorsText = p.authors.map((a) => a.name).join(' ');
    return [p.title, p.title, authorsText, p.journal || '', p.abstract || '', p.type].join(' ');
  });
  // minDf=1 (not 3, unlike the clustering corpus): with only 88 documents,
  // a specific author surname or a technical term may genuinely appear in
  // just one abstract — for search that's exactly the kind of rare,
  // discriminating term IDF is supposed to reward, not filter out.
  const tfidf = fitTfidf(blobs, { maxFeatures: 3000, minDf: 1 });
  return { tfidf, publications };
}

function getIndex(): SearchIndex {
  if (!cached) cached = buildIndex();
  return cached;
}

/**
 * Ranks the corpus against a query by cosine similarity. An empty query
 * returns every publication (browse-all), unranked. A non-empty query with
 * zero vocabulary overlap with any document returns no results — same "no
 * real signal, don't guess" principle used for the clustering classifier.
 */
export function searchWithCosine(query: string): Publication[] {
  const { tfidf, publications } = getIndex();
  const trimmed = query.trim();

  if (!trimmed) {
    return publications.map((p) => ({ ...p, relevanceScore: undefined }));
  }

  const queryVec = vectorize(tfidf, trimmed);
  const scored = publications
    .map((p, i) => ({ pub: p, score: cosineSimilarity(queryVec, tfidf.vectors[i]) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((s) => ({ ...s.pub, relevanceScore: s.score }));
}
