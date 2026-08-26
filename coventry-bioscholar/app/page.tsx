import Link from 'next/link';
import SearchBar from '@/components/SearchBar';

const EXAMPLE_QUERIES = ['mental health', 'public health', 'social care', 'digital health'];

export default function HomePage() {
  return (
    <div className="flex flex-col items-center px-4 pb-16 pt-[12vh] sm:px-6">
      <div className="w-full max-w-content text-center">
        <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-lg font-bold text-white">
          CBS
        </span>
        <h1 className="text-[32px] font-bold leading-tight text-navy sm:text-[36px]">
          Coventry <span className="text-deep-blue">BioScholar</span>
        </h1>
        <p className="mt-2 text-[15px] text-muted">Academic Publications &amp; Research Discovery</p>

        <div className="mx-auto mt-8">
          <SearchBar size="lg" autoFocus placeholder="Search publications, authors, or topics" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {EXAMPLE_QUERIES.map((q) => (
            <Link
              key={q}
              href={`/search?q=${encodeURIComponent(q)}`}
              className="rounded-full border border-hairline bg-white px-3.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-deep-blue hover:text-deep-blue"
            >
              {q}
            </Link>
          ))}
        </div>

        <Link
          href="/search"
          className="mt-8 inline-flex items-center rounded-md border border-hairline bg-white px-5 py-2.5 text-sm font-medium text-deep-blue transition-colors hover:border-deep-blue"
        >
          Explore Publications
        </Link>
      </div>
    </div>
  );
}
