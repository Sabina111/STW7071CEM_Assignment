'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getPublicationById } from '@/lib/api';
import { getSavedIds, getRecentSearches, getClassifications, type RecentSearch, type ClassificationRecord } from '@/lib/storage';
import type { Publication } from '@/lib/types';
import ProfileCard from '@/components/ProfileCard';
import PublicationList from '@/components/PublicationList';
import { truncate } from '@/lib/utils';

const RESEARCH_INTERESTS = ['Public Health', 'Digital Health', 'Community Care', 'Healthcare Data'];

export default function ProfilePage() {
  const [saved, setSaved] = useState<Publication[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [classifications, setClassifications] = useState<ClassificationRecord[]>([]);

  useEffect(() => {
    setRecentSearches(getRecentSearches());
    setClassifications(getClassifications());

    const ids = getSavedIds();
    setSavedCount(ids.length);
    if (!ids.length) {
      setLoadingSaved(false);
      return;
    }
    Promise.all(ids.map((id) => getPublicationById(id)))
      .then((pubs) => setSaved(pubs.filter((p): p is Publication => p !== null)))
      .finally(() => setLoadingSaved(false));
  }, []);

  return (
    <div className="mx-auto max-w-content px-4 py-8 sm:px-6">
      <ProfileCard
        name="Sabina Pandit"
        role="MSc Data Science and Computational Intelligence Student, Coventry University"
        interests={RESEARCH_INTERESTS}
        savedCount={savedCount}
        searchCount={recentSearches.length}
        classificationCount={classifications.length}
      />

      <section className="mt-8">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Saved publications</h2>
        <PublicationList
          results={saved}
          loading={loadingSaved}
          emptyTitle="No saved publications yet"
          emptyMessage="Save a publication from search results to see it here."
        />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Recent searches</h2>
        {recentSearches.length === 0 ? (
          <p className="text-sm text-muted">No searches yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((s) => (
              <Link
                key={s.query}
                href={`/search?q=${encodeURIComponent(s.query)}`}
                className="rounded-full border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-muted hover:border-deep-blue hover:text-deep-blue"
              >
                {s.query}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Recent classifications</h2>
        {classifications.length === 0 ? (
          <p className="text-sm text-muted">
            No documents classified yet. Try the{' '}
            <Link href="/clustering" className="text-deep-blue hover:underline">
              Document Clustering
            </Link>{' '}
            tool.
          </p>
        ) : (
          <ul className="space-y-2">
            {classifications.map((c, i) => (
              <li key={i} className="rounded-lg border border-hairline bg-white p-3 text-sm">
                <span className="rounded bg-light-blue px-2 py-0.5 text-xs font-semibold text-deep-blue">
                  {c.cluster}
                </span>
                <p className="mt-1.5 text-ink/90">{truncate(c.text, 120)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
