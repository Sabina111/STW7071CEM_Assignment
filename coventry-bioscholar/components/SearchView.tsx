'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { searchPublications } from '@/lib/api';
import { addRecentSearch } from '@/lib/storage';
import { formatNumber } from '@/lib/utils';
import type { Publication } from '@/lib/types';
import SearchBar from './SearchBar';
import SearchFilters from './SearchFilters';
import PublicationList from './PublicationList';
import LoadingSkeleton from './LoadingSkeleton';

const SORT_OPTIONS: { label: string; value: 'relevance' | 'newest' | 'cited' }[] = [
  { label: 'Relevance', value: 'relevance' },
  { label: 'Newest', value: 'newest' },
  { label: 'Most cited', value: 'cited' },
];

export default function SearchView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get('q') || '';
  const year = searchParams.get('year') || '';
  const type = searchParams.get('type') || '';
  const sort = (searchParams.get('sort') as 'relevance' | 'newest' | 'cited') || 'relevance';

  const [results, setResults] = useState<Publication[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    searchPublications(q, { year, type, sort })
      .then((res) => {
        if (cancelled) return;
        setResults(res.results);
        setTotal(res.total);
        if (q.trim()) addRecentSearch(q.trim());
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Something went wrong while searching.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, year, type, sort]);

  function setSort(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', next);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6 max-w-content">
        <SearchBar defaultValue={q} />
      </div>

      <div className="flex flex-col gap-8 md:flex-row">
        <SearchFilters />

        <div className="min-w-0 flex-1">
          {error ? (
            <div className="flex items-start gap-2 rounded-lg border border-hairline bg-white p-5 text-sm text-ink">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-muted" />
              <div>
                <p className="font-semibold">Couldn&apos;t load results</p>
                <p className="mt-1 text-muted">{error} Check NEXT_PUBLIC_API_URL, or set NEXT_PUBLIC_USE_MOCK_DATA=true.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] text-muted">
                  {loading
                    ? 'Searching…'
                    : q
                      ? `About ${formatNumber(total)} result${total === 1 ? '' : 's'} for "${q}"`
                      : `Showing ${formatNumber(total)} publication${total === 1 ? '' : 's'}`}
                </p>
                <div className="flex items-center gap-1 rounded-md border border-hairline bg-white p-0.5">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSort(opt.value)}
                      aria-pressed={sort === opt.value}
                      className={
                        'rounded px-2.5 py-1 text-xs font-medium transition-colors ' +
                        (sort === opt.value ? 'bg-light-blue text-deep-blue' : 'text-muted hover:text-ink')
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <LoadingSkeleton />
              ) : (
                <PublicationList
                  results={results}
                  emptyTitle={`No documents match "${q}"`}
                  emptyMessage="Try fewer words, widen the year range, or clear the type filter."
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
