import Link from 'next/link';
import type { Metadata } from 'next';
import { Search, Sparkles, ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Tasks — Coventry BioScholar',
};

export default function TasksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Information Retrieval</p>
      <h1 className="mt-1 text-[28px] font-bold text-navy sm:text-[32px]">Search Engine &amp; Document Clustering</h1>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <TaskCard
          eyebrow="Task 1"
          title="Search Engine"
          description="Search publications associated with members of Coventry University's Centre for Healthcare and Community Transformation."
          href="/search"
          cta="Open Search"
          icon={<Search size={18} />}
        />
        <TaskCard
          eyebrow="Task 2"
          title="Document Clustering"
          description="Assign a new text document to one of three learned clusters: Economics, Entertainment or Politics."
          href="/clustering"
          cta="Open Clustering"
          icon={<Sparkles size={18} />}
        />
      </div>
    </div>
  );
}

function TaskCard({
  eyebrow,
  title,
  description,
  href,
  cta,
  icon,
}: {
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-lg border border-hairline bg-white p-6">
      <div className="flex items-center gap-2 text-deep-blue">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">{eyebrow}</span>
      </div>
      <h2 className="mt-2 text-lg font-bold text-ink">{title}</h2>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{description}</p>
      <Link
        href={href}
        className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-md bg-deep-blue px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy"
      >
        {cta} <ArrowRight size={14} />
      </Link>
    </div>
  );
}
