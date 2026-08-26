import { Suspense } from 'react';
import type { Metadata } from 'next';
import SearchView from '@/components/SearchView';
import LoadingSkeleton from '@/components/LoadingSkeleton';

export const metadata: Metadata = {
  title: 'Search — Coventry BioScholar',
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <LoadingSkeleton count={4} />
        </div>
      }
    >
      <SearchView />
    </Suspense>
  );
}
