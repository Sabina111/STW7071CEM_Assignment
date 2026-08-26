import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About — Coventry BioScholar',
};

const FEATURES = [
  {
    title: 'Search',
    body: 'Full-text search across crawled publications from the Centre for Healthcare and Community Transformation, with filters for year and publication type.',
  },
  {
    title: 'Author profiles',
    body: 'Each author page lists their publications and links out to their PurePortal profile.',
  },
  {
    title: 'Document clustering',
    body: 'Paste in a document or abstract to see which existing research category it is predicted to belong to.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-ink">About Coventry BioScholar</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        Coventry BioScholar is a student project built for a university assignment. It is a Google
        Scholar&ndash;style interface for exploring publications from Coventry University&apos;s Centre for
        Healthcare and Community Transformation, combining a search engine over crawled publication data with a
        document clustering tool.
      </p>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        This is the frontend only. Search, clustering and crawling are all implemented in a separate Python
        backend; this app just displays the results and talks to that backend over a small API layer
        (<code className="rounded bg-light-blue px-1.5 py-0.5 text-[13px] text-deep-blue">lib/api.ts</code>). While
        that backend is offline, the app runs entirely on built-in mock data.
      </p>

      <h2 className="mt-8 mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Features</h2>
      <ul className="space-y-4">
        {FEATURES.map((f) => (
          <li key={f.title} className="rounded-lg border border-hairline bg-white p-4">
            <p className="text-sm font-semibold text-ink">{f.title}</p>
            <p className="mt-1 text-sm text-muted">{f.body}</p>
          </li>
        ))}
      </ul>

      <a
        href="https://pureportal.coventry.ac.uk/"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-deep-blue hover:underline"
      >
        View the Centre for Healthcare and Community Transformation on PurePortal <ExternalLink size={14} />
      </a>
    </div>
  );
}
