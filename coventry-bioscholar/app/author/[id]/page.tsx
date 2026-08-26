import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { getAuthorById } from '@/lib/api';
import PublicationList from '@/components/PublicationList';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const author = await getAuthorById(params.id).catch(() => null);
  return { title: author ? `${author.name} — Coventry BioScholar` : 'Author — Coventry BioScholar' };
}

export default async function AuthorPage({ params }: { params: { id: string } }) {
  let author;
  let loadError: string | null = null;

  try {
    author = await getAuthorById(params.id);
  } catch (err) {
    loadError = err instanceof Error ? err.message : 'Something went wrong.';
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <p className="text-sm text-ink">Couldn&apos;t load this author. {loadError}</p>
        <Link href="/search" className="mt-3 inline-flex items-center gap-1 text-sm text-deep-blue hover:underline">
          <ArrowLeft size={14} /> Back to search
        </Link>
      </div>
    );
  }

  if (!author) {
    return (
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <p className="text-sm text-ink">This author profile couldn&apos;t be found.</p>
        <Link href="/search" className="mt-3 inline-flex items-center gap-1 text-sm text-deep-blue hover:underline">
          <ArrowLeft size={14} /> Back to search
        </Link>
      </div>
    );
  }

  const initials = author.name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="mx-auto max-w-content px-4 py-8 sm:px-6">
      <Link href="/search" className="inline-flex items-center gap-1 text-xs text-muted hover:text-deep-blue">
        <ArrowLeft size={13} /> Back to search
      </Link>

      <div className="mt-4 flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy text-base font-bold text-white">
          {initials}
        </span>
        <div>
          <h1 className="text-[22px] font-bold text-ink">{author.name}</h1>
          {author.department && <p className="mt-0.5 text-sm text-muted">{author.department}</p>}
          {author.profileUrl && (
            <a
              href={author.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-deep-blue hover:underline"
            >
              View on PurePortal <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
          Publications ({author.publications.length})
        </h2>
        <PublicationList results={author.publications} />
      </section>
    </div>
  );
}
