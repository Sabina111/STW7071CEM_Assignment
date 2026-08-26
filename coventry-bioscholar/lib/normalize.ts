/**
 * Shared by lib/api.ts (normalising live backend responses) and lib/mockData.ts
 * (normalising the embedded crawler CSV rows) — kept separate from api.ts so
 * mockData.ts can use it without creating a circular import.
 */
import type { Author, Publication, PublicationType } from './types';
import { slugify } from './utils';

const KNOWN_TYPES: PublicationType[] = ['Journal Article', 'Book', 'Book Chapter', 'Conference Paper'];

function normalizeType(raw: unknown): PublicationType {
  const s = String(raw ?? '').toLowerCase();
  if (KNOWN_TYPES.some((t) => t.toLowerCase() === s)) {
    return KNOWN_TYPES.find((t) => t.toLowerCase() === s)!;
  }
  if (s.includes('book chapter') || s.includes('chapter')) return 'Book Chapter';
  if (s.includes('conference')) return 'Conference Paper';
  if (s.includes('book')) return 'Book';
  return 'Journal Article';
}

function splitList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  const s = String(value ?? '').trim();
  if (!s) return [];
  return s
    .split(/;|\|/)
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Accepts either a well-formed Publication or a raw crawler-shaped row and returns a Publication. */
export function normalizePublication(raw: any): Publication {
  if (Array.isArray(raw.authors) && raw.authors.length && typeof raw.authors[0] === 'object') {
    // Already shaped like Publication.
    return {
      id: raw.id || slugify(raw.title),
      title: raw.title,
      authors: raw.authors,
      year: Number(raw.year) || 0,
      type: normalizeType(raw.type),
      abstract: raw.abstract || undefined,
      publicationUrl: raw.publicationUrl || raw.url || undefined,
      doi: raw.doi || undefined,
      journal: raw.journal && raw.journal !== 'N/A' ? raw.journal : undefined,
      publisher: raw.publisher || undefined,
      keywords: raw.keywords || undefined,
      citations: typeof raw.citations === 'number' ? raw.citations : undefined,
    };
  }

  // Raw crawler shape: authors + author_profile_urls as parallel semicolon-joined strings.
  const names = splitList(raw.authors ?? raw.author);
  const profiles = splitList(raw.author_profile_urls ?? raw.authorProfiles);
  const authors: Author[] = names.map((name, i) => ({
    id: slugify(name),
    name,
    profileUrl: profiles[i] || undefined,
    department: 'Centre for Healthcare and Community Transformation',
  }));

  return {
    id: raw.id || slugify(raw.title || `record-${Math.random().toString(36).slice(2, 8)}`),
    title: raw.title || 'Untitled record',
    authors,
    year: Number(raw.year) || 0,
    type: normalizeType(raw.type),
    abstract: raw.abstract || undefined,
    publicationUrl: raw.publicationUrl || raw.url || undefined,
    doi: raw.doi || undefined,
    journal: raw.journal && raw.journal !== 'N/A' ? raw.journal : undefined,
    publisher: raw.publisher || undefined,
    keywords: raw.keywords || undefined,
    citations: typeof raw.citations === 'number' ? raw.citations : undefined,
  };
}
