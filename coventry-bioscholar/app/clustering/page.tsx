import type { Metadata } from 'next';
import ClusterClassifier from '@/components/ClusterClassifier';
import DatasetOverview from '@/components/clustering/DatasetOverview';
import { getModelSummary } from '@/lib/clustering/engine';

export const metadata: Metadata = {
  title: 'Document Clustering — Coventry BioScholar',
};

export default function ClusteringPage() {
  const model = getModelSummary();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-ink">Document Clustering</h1>
      <p className="mt-1 text-sm text-muted">Classify a new document into an existing category</p>

      <div className="mt-6">
        <DatasetOverview model={model} />
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
          6. Classify a new document
        </h2>
        <ClusterClassifier />
      </div>
    </div>
  );
}
