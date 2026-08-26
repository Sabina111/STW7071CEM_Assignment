import type { Category, ClusteringModelSummary } from '@/lib/clustering/engine';
import ClusterVisualization from './ClusterVisualization';
import { formatNumber } from '@/lib/utils';

const CATEGORY_ORDER: Category[] = ['Economics', 'Entertainment', 'Politics'];

export default function DatasetOverview({ model }: { model: ClusteringModelSummary }) {
  return (
    <div className="space-y-5">
      <Panel title="1. Dataset">
        <p className="text-sm text-ink">
          <strong>{formatNumber(model.totalDocs)} real documents</strong> across the 3 required categories
          (collected by the crawler in <code className="rounded bg-light-blue px-1.5 py-0.5 text-[13px] text-deep-blue">Task2_Kmeans.ipynb</code>):
        </p>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {CATEGORY_ORDER.map((cat) => (
            <div key={cat} className="rounded-md bg-canvas p-3 text-center">
              <p className="text-lg font-bold text-navy">{model.categoryCounts[cat]}</p>
              <p className="text-xs text-muted">{cat}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{model.sourcesNote}</p>
      </Panel>

      <Panel title="2. Text preprocessing">
        <p className="text-sm text-muted">
          Every document (and every new document you classify below) goes through the same steps: lowercase →
          strip URLs/punctuation → tokenize → remove stopwords → light stemming. Example, from the first document
          in the dataset:
        </p>
        <div className="mt-3 space-y-2 text-xs">
          <PreprocessStep label="Raw text (truncated)">{model.examplePreprocessing.raw}…</PreprocessStep>
          <PreprocessStep label="Cleaned (lowercased, punctuation/URLs stripped)">
            {model.examplePreprocessing.cleaned}…
          </PreprocessStep>
          <PreprocessStep label="Final tokens (stopwords removed, stemmed)">
            {model.examplePreprocessing.tokens.join(', ')}…
          </PreprocessStep>
        </div>
      </Panel>

      <Panel title="3. TF-IDF vectorisation">
        <p className="text-sm text-ink">
          Vocabulary of <strong>{formatNumber(model.vocabSize)} terms</strong> (min document frequency 3, capped at
          400 features), each document represented as an L2-normalised TF-IDF vector. Top TF-IDF terms per category:
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {CATEGORY_ORDER.map((cat) => (
            <div key={cat} className="rounded-md border border-hairline p-3">
              <p className="mb-1.5 text-xs font-semibold text-ink">{cat}</p>
              <div className="flex flex-wrap gap-1">
                {model.topTermsByCategory[cat].map((term) => (
                  <span key={term} className="rounded-full bg-light-blue px-2 py-0.5 text-[11px] text-deep-blue">
                    {term}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="4. K-Means clustering (k = 6, mapped to 3 categories)">
        <p className="text-sm text-ink">
          K-Means (k-means++ seeding, 8 restarts) run directly on the TF-IDF vectors, using cosine-equivalent
          distance (vectors are L2-normalised, so minimising Euclidean distance is equivalent to maximising cosine
          similarity). K is deliberately <strong>6</strong>, not 3 — with exactly 3 clusters, Entertainment and
          Politics shared enough general-news vocabulary that K-Means merged most of Entertainment into the
          Politics cluster. Over-clustering gives it room to separate them; each of the 6 clusters below is then
          mapped to whichever category it overlaps with most (majority vote), and clusters mapped to the same
          category have their centroids averaged together — the same fix Task2_Kmeans.ipynb uses for the
          equivalent Politics/Economics collision in its own pipeline.
        </p>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-hairline text-left text-xs text-muted">
              <th className="pb-1.5 font-medium">Cluster</th>
              <th className="pb-1.5 font-medium">Mapped category</th>
              <th className="pb-1.5 font-medium text-right">Documents</th>
            </tr>
          </thead>
          <tbody>
            {model.clusterSizes.map((size, clusterId) => (
              <tr key={clusterId} className="border-b border-hairline/60 last:border-0">
                <td className="py-1.5 text-muted">#{clusterId}</td>
                <td className="py-1.5 font-medium text-ink">{model.clusterToCategory[clusterId]}</td>
                <td className="py-1.5 text-right tabular-nums text-ink">{size}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-ink">
          Overall agreement with the known categories: <strong>{(model.accuracy * 100).toFixed(1)}%</strong> of
          documents landed in the cluster matching their real category.
        </p>
      </Panel>

      <Panel title="5. Clustering visualisation">
        <p className="mb-3 text-sm text-muted">
          The full TF-IDF vectors (400 dimensions) are reduced to 2D with PCA <em>for this plot only</em> — the
          actual clustering above ran on the full-dimensional vectors, not this projection.
        </p>
        <ClusterVisualization points={model.points} />
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-hairline bg-white p-5">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}

function PreprocessStep({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md bg-canvas p-2.5">
      <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="break-words font-mono text-[11.5px] leading-relaxed text-ink">{children}</p>
    </div>
  );
}
