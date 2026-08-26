'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchBarProps {
  defaultValue?: string;
  size?: 'lg' | 'md';
  autoFocus?: boolean;
  placeholder?: string;
}

export default function SearchBar({ defaultValue = '', size = 'md', autoFocus, placeholder }: SearchBarProps) {
  const [value, setValue] = useState(defaultValue);
  const router = useRouter();
  const isLarge = size === 'lg';

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (value.trim()) params.set('q', value.trim());
    router.push(`/search?${params.toString()}`);
  }

  return (
    <form onSubmit={handleSubmit} role="search" aria-label="Search publications" className="w-full">
      <label htmlFor="search-input" className="sr-only">
        Search publications
      </label>
      <div
        className={cn(
          'flex items-center rounded-lg border border-hairline bg-white shadow-sm transition-shadow focus-within:shadow-md focus-within:ring-1 focus-within:ring-deep-blue',
          isLarge ? 'h-14' : 'h-11'
        )}
      >
        <Search
          size={isLarge ? 20 : 18}
          className="ml-4 shrink-0 text-muted"
          aria-hidden="true"
        />
        <input
          id="search-input"
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus={autoFocus}
          placeholder={placeholder ?? 'Search publications, authors, or topics'}
          className={cn(
            'w-full min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted',
            isLarge ? 'text-base' : 'text-sm'
          )}
        />
        <button
          type="submit"
          className={cn(
            'mr-1.5 shrink-0 rounded-md bg-deep-blue font-medium text-white transition-colors hover:bg-navy',
            isLarge ? 'px-5 py-2.5 text-sm' : 'px-4 py-1.5 text-sm'
          )}
        >
          Search
        </button>
      </div>
    </form>
  );
}
