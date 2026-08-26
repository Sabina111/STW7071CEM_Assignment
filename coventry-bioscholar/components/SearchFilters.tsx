'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { PublicationType } from '@/lib/types';

const YEAR_OPTIONS: { label: string; value: string }[] = [
  { label: 'Any time', value: '' },
  { label: 'Since 2024', value: '2024' },
  { label: 'Since 2022', value: '2022' },
  { label: 'Since 2020', value: '2020' },
];

const TYPE_OPTIONS: { label: string; value: string }[] = [
  { label: 'All types', value: '' },
  { label: 'Journal Article', value: 'Journal Article' satisfies PublicationType },
  { label: 'Book', value: 'Book' satisfies PublicationType },
  { label: 'Book Chapter', value: 'Book Chapter' satisfies PublicationType },
  { label: 'Conference Paper', value: 'Conference Paper' satisfies PublicationType },
];

export default function SearchFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeYear = searchParams.get('year') || '';
  const activeType = searchParams.get('type') || '';

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <aside className="md:w-52 md:shrink-0" aria-label="Filters">
      <div className="flex gap-8 overflow-x-auto pb-2 md:block md:space-y-7 md:overflow-visible md:pb-0">
        <FacetGroup title="Year">
          <ul className="space-y-1 whitespace-nowrap md:whitespace-normal">
            {YEAR_OPTIONS.map((opt) => (
              <FacetItem
                key={opt.value}
                active={activeYear === opt.value}
                onClick={() => setParam('year', opt.value)}
              >
                {opt.label}
              </FacetItem>
            ))}
          </ul>
        </FacetGroup>

        <FacetGroup title="Publication type">
          <ul className="space-y-1 whitespace-nowrap md:whitespace-normal">
            {TYPE_OPTIONS.map((opt) => (
              <FacetItem
                key={opt.value}
                active={activeType === opt.value}
                onClick={() => setParam('type', opt.value)}
              >
                {opt.label}
              </FacetItem>
            ))}
          </ul>
        </FacetGroup>
      </div>
    </aside>
  );
}

function FacetGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="shrink-0">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </div>
  );
}

function FacetItem({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          'block w-full rounded-md px-2 py-1 text-left text-[13.5px] transition-colors',
          active ? 'bg-light-blue font-semibold text-deep-blue' : 'text-muted hover:bg-canvas hover:text-ink'
        )}
      >
        {children}
      </button>
    </li>
  );
}
