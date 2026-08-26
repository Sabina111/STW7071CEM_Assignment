import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  message?: string;
  children?: ReactNode;
}

export default function EmptyState({
  title = 'No results found',
  message = 'Try different keywords, widen your filters, or check the spelling.',
  children,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-hairline bg-white px-6 py-14 text-center">
      <SearchX size={28} className="mb-3 text-muted" aria-hidden="true" />
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
