'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ExternalLink, UserRound } from 'lucide-react';
import type { Publication } from '@/lib/types';
import { isSaved, toggleSaved } from '@/lib/storage';
import { cn } from '@/lib/utils';

export default function PublicationResult({ publication }: { publication: Publication }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(isSaved(publication.id));
  }, [publication.id]);

  const firstAuthor = publication.authors[0];

  return (
    <article className="rounded-lg border border-hairline bg-white p-5">
      <h3 className="text-[17px] font-bold leading-snug">
        <Link href={`/publication/${publication.id}`} className="text-deep-blue hover:underline">
          {publication.title}
        </Link>
      </h3>

      <p className="mt-1 text-[13px] text-muted">
        {publication.authors.map((a, i) => (
          <span key={a.id || a.name}>
            {a.profileUrl ? (
              <a
                href={a.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-deep-blue hover:underline"
              >
                {a.name}
              </a>
            ) : a.id ? (
              <Link href={`/author/${a.id}`} className="hover:text-deep-blue hover:underline">
                {a.name}
              </Link>
            ) : (
              <span>{a.name}</span>
            )}
            {i < publication.authors.length - 1 && '; '}
          </span>
        ))}
        {' — '}
        {publication.year || 'n.d.'} &middot; {publication.type}
        {publication.journal ? <> &middot; {publication.journal}</> : null}
        {typeof publication.relevanceScore === 'number' && (
          <>
            {' '}
            &middot;{' '}
            <span className="text-deep-blue" title="Cosine similarity between your query and this publication">
              relevance {publication.relevanceScore.toFixed(3)}
            </span>
          </>
        )}
      </p>

      {publication.abstract && (
        <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-ink/90">{publication.abstract}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
        {publication.publicationUrl && (
          <a
            href={publication.publicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-muted hover:text-deep-blue"
          >
            <ExternalLink size={13} /> Publication
          </a>
        )}
        {firstAuthor && (firstAuthor.profileUrl || firstAuthor.id) && (
          <a
            href={firstAuthor.profileUrl || `/author/${firstAuthor.id}`}
            target={firstAuthor.profileUrl ? '_blank' : undefined}
            rel={firstAuthor.profileUrl ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-1 font-medium text-muted hover:text-deep-blue"
          >
            <UserRound size={13} /> Author profile
          </a>
        )}
        <button
          type="button"
          onClick={() => setSaved(toggleSaved(publication.id))}
          aria-pressed={saved}
          className={cn(
            'inline-flex items-center gap-1 font-medium hover:text-deep-blue',
            saved ? 'text-deep-blue' : 'text-muted'
          )}
        >
          <Bookmark size={13} fill={saved ? 'currentColor' : 'none'} />
          {saved ? 'Saved' : 'Save'}
        </button>
      </div>
    </article>
  );
}
