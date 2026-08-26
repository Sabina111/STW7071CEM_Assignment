import type { Publication } from '@/lib/types';
import PublicationResult from './PublicationResult';
import LoadingSkeleton from './LoadingSkeleton';
import EmptyState from './EmptyState';

interface PublicationListProps {
  results: Publication[];
  loading?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
}

export default function PublicationList({ results, loading, emptyTitle, emptyMessage }: PublicationListProps) {
  if (loading) return <LoadingSkeleton />;
  if (!results.length) return <EmptyState title={emptyTitle} message={emptyMessage} />;

  return (
    <div className="space-y-4">
      {results.map((pub) => (
        <PublicationResult key={pub.id} publication={pub} />
      ))}
    </div>
  );
}
