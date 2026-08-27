export interface Author {
  id?: string;
  name: string;
  /** External PurePortal profile URL, e.g. https://pureportal.coventry.ac.uk/en/persons/... */
  profileUrl?: string;
  department?: string;
}

export type PublicationType = 'Journal Article' | 'Book' | 'Book Chapter' | 'Conference Paper';

export interface Publication {
  id: string;
  title: string;
  authors: Author[];
  year: number;
  type: PublicationType;
  abstract?: string;
  /** External link to the publication (DOI landing page or PurePortal record). */
  publicationUrl?: string;
  doi?: string;
  journal?: string;
  publisher?: string;
  keywords?: string[];
  /**
   * Optional citation count. Not part of the crawler's CSV output, so a real backend
   * may omit it entirely — the UI degrades gracefully (relevance/newest sort still work).
   */
  citations?: number;
  /**
   * Cosine similarity to the current search query (0..1), set by
   * lib/search/engine.ts when ranking mock-mode results. Undefined for a
   * browse-all (empty query) listing, or when a live backend doesn't supply one.
   */
  relevanceScore?: number;
}

export interface AuthorProfile extends Author {
  publications: Publication[];
}

export interface ClusterPrediction {
  cluster: string;
  confidence?: number;
}

export interface SearchFilters {
  /** "since" year, e.g. "2022" means 2022-onwards. Empty/undefined = any time. */
  year?: string;
  type?: PublicationType | string;
  sort?: 'relevance' | 'newest' | 'cited';
}

export interface SearchResponse {
  query: string;
  total: number;
  results: Publication[];
}
