/**
 * Small localStorage-backed helpers for the demo "My Profile" activity stats
 * (saved publications, recent searches, recent classifications). There is no
 * authentication in this app — this is per-browser, per-device state only.
 */
import type { ClusterPrediction } from './types';

const SAVED_KEY = 'bioscholar.saved';
const SEARCHES_KEY = 'bioscholar.recentSearches';
const CLASSIFICATIONS_KEY = 'bioscholar.recentClassifications';
const MAX_RECENT = 8;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode, quota) — fail silently */
  }
}

export function getSavedIds(): string[] {
  return readJson<string[]>(SAVED_KEY, []);
}

export function isSaved(id: string): boolean {
  return getSavedIds().includes(id);
}

export function toggleSaved(id: string): boolean {
  const ids = getSavedIds();
  const idx = ids.indexOf(id);
  if (idx >= 0) {
    ids.splice(idx, 1);
  } else {
    ids.push(id);
  }
  writeJson(SAVED_KEY, ids);
  return ids.includes(id);
}

export interface RecentSearch {
  query: string;
  at: string; // ISO timestamp
}

export function addRecentSearch(query: string): void {
  const q = query.trim();
  if (!q) return;
  const existing = readJson<RecentSearch[]>(SEARCHES_KEY, []).filter((s) => s.query !== q);
  const next = [{ query: q, at: new Date().toISOString() }, ...existing].slice(0, MAX_RECENT);
  writeJson(SEARCHES_KEY, next);
}

export function getRecentSearches(): RecentSearch[] {
  return readJson<RecentSearch[]>(SEARCHES_KEY, []);
}

export interface ClassificationRecord extends ClusterPrediction {
  text: string;
  at: string; // ISO timestamp
}

export function addClassification(record: Omit<ClassificationRecord, 'at'>): void {
  const existing = readJson<ClassificationRecord[]>(CLASSIFICATIONS_KEY, []);
  const next = [{ ...record, at: new Date().toISOString() }, ...existing].slice(0, MAX_RECENT);
  writeJson(CLASSIFICATIONS_KEY, next);
}

export function getClassifications(): ClassificationRecord[] {
  return readJson<ClassificationRecord[]>(CLASSIFICATIONS_KEY, []);
}
