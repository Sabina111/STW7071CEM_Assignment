import Link from 'next/link';
import type { Metadata } from 'next';
import { ExternalLink, ArrowLeft } from 'lucide-react';
import { getPublicationById } from '@/lib/api';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const pub = await getPublicationById(params.id).catch(() => null);
  return { title: pub ? `${pub.title} — Coventry BioScholar` : 'Publication — Coventry BioScholar' };
}

export default async function PublicationPage({ params }: { params: { id: string } }) {
  let publication;
  let loadError: string | null = null;

  try {
    publication = await getPublicationById(params.id);
  } catch (err) {
    loadError = err instanceof Error ? err.message : 'Something went wrong.';
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <p className="text-sm text-ink">Couldn&apos;t load this publication. {loadError}</p>
        <Link href="/search" className="mt-3 inline-flex items-center gap-1 text-sm text-deep-blue hover:underline">
          <ArrowLeft size={14} /> Back to search
        </Link>
      </div>
    );
  }

  if (!publication) {
    return (
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <p className="text-sm text-ink">This publication couldn&apos;t be found.</p>
        <Link href="/search" className="mt-3 inline-flex items-center gap-1 text-sm text-deep-blue hover:underline">
          <ArrowLeft size={14} /> Back to search
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-content px-4 py-8 sm:px-6">
      <Link href="/search" className="inline-flex items-center gap-1 text-xs text-muted hover:text-deep-blue">
        <ArrowLeft size={13} /> Back to search
      </Link>

      <h1 className="mt-3 text-[26px] font-bold leading-snug text-ink">{publication.title}</h1>

      <p className="mt-2 text-sm text-muted">
        {publication.authors.map((a, i) => (
          <span key={a.id || a.name}>
            {a.profileUrl ? (
              <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="hover:text-deep-blue hover:underline">
                {a.name}
              </a>
            ) : a.id ? (
              <Link href={`/author/${a.id}`} className="hover:text-deep-blue hover:underline">
                {a.name}
              </Link>
            ) : (
              a.name
            )}
            {i < publication.authors.length - 1 && '; '}
          </span>
        ))}
      </p>

      <p className="mt-1 text-sm text-muted">
        {publication.year || 'n.d.'} &middot; {publication.type}
        {publication.journal ? <> &middot; {publication.journal}</> : null}
      </p>

      {publication.abstract && (
        <section className="mt-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Abstract</h2>
          <p className="text-[14.5px] leading-relaxed text-ink">{publication.abstract}</p>
        </section>
      )}

      <section className="mt-6 rounded-lg border border-hairline bg-white p-5">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Details</h2>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {publication.doi && (
            <div>
              <dt className="text-muted">DOI</dt>
              <dd className="text-ink">{publication.doi}</dd>
            </div>
          )}
          {publication.journal && (
            <div>
              <dt className="text-muted">Journal</dt>
              <dd className="text-ink">{publication.journal}</dd>
            </div>
          )}
          {publication.publisher && (
            <div>
              <dt className="text-muted">Publisher</dt>
              <dd className="text-ink">{publication.publisher}</dd>
            </div>
          )}
          <div>
            <dt className="text-muted">Type</dt>
            <dd className="text-ink">{publication.type}</dd>
          </div>
        </dl>

        {publication.keywords && publication.keywords.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {publication.keywords.map((k) => (
              <span key={k} className="rounded-full bg-light-blue px-2.5 py-1 text-xs font-medium text-deep-blue">
                {k}
              </span>
            ))}
          </div>
        )}
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {publication.doi && (
          <a
            href={`https://doi.org/${publication.doi}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md bg-deep-blue px-4 py-2 text-sm font-medium text-white hover:bg-navy"
          >
            View publication <ExternalLink size={14} />
          </a>
        )}
        {publication.publicationUrl && (
          <a
            href={publication.publicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-white px-4 py-2 text-sm font-medium text-deep-blue hover:border-deep-blue"
          >
            View on PurePortal <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}
