'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { classifyDocument, type ClassificationResult } from '@/lib/clustering/engine';
import { addClassification, getClassifications, type ClassificationRecord } from '@/lib/storage';
import { truncate } from '@/lib/utils';
import CosineScores from './clustering/CosineScores';

export default function ClusterClassifier() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [recent, setRecent] = useState<ClassificationRecord[]>([]);

  useEffect(() => {
    setRecent(getClassifications());
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setResult(null);

    // Yield one frame so "Classifying…" actually paints before the (real,
    // synchronous) TF-IDF + cosine-similarity computation runs — on the
    // very first call this also includes building the TF-IDF/K-Means model,
    // which takes a moment; every call after that is near-instant since the
    // model is cached in memory for the rest of the session.
    setTimeout(() => {
      try {
        const prediction = classifyDocument(trimmed);
        setResult(prediction);
        addClassification({ text: trimmed, cluster: prediction.predicted, confidence: prediction.scores[prediction.predicted] });
        setRecent(getClassifications());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong while classifying.');
      } finally {
        setLoading(false);
      }
    }, 0);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr,320px]">
      <div>
        <form onSubmit={handleSubmit}>
          <label htmlFor="cluster-text" className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted">
            Document text
          </label>
          <textarea
            id="cluster-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={9}
            placeholder="Paste an abstract or document excerpt to classify it into an existing category…"
            className="w-full rounded-lg border border-hairline bg-white p-4 text-sm leading-relaxed outline-none focus:ring-1 focus:ring-deep-blue"
          />
          <div className="mt-3 flex items-center gap-3">
            <button
              type="submit"
              disabled={loading || !text.trim()}
              className="rounded-md bg-deep-blue px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Classifying…' : 'Classify Document'}
            </button>
            {loading && <span className="text-xs text-muted">Vectorising with TF-IDF and comparing to cluster centroids…</span>}
          </div>
        </form>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-hairline bg-white p-4 text-sm">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-muted" />
            <p className="text-muted">{error}</p>
          </div>
        )}

        {result && !error && (
          <div className="mt-4 rounded-lg border border-hairline bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              <Sparkles size={14} /> Predicted cluster
            </div>
            <p className="mt-2 inline-block rounded-full bg-light-blue px-3 py-1 text-sm font-semibold text-deep-blue">
              {result.predicted}
            </p>

            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Cosine similarity scores</p>
              <CosineScores scores={result.scores} predicted={result.predicted} />
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              {result.method === 'tfidf-kmeans' ? (
                <>
                  The document was converted into the same TF-IDF vector space as the training corpus
                  ({result.matchedVocabTerms} of its words matched the model&apos;s vocabulary), then compared by
                  cosine similarity to each category&apos;s cluster centroid. <strong className="text-ink">{result.predicted}</strong> scored
                  highest at {result.scores[result.predicted].toFixed(3)}.
                </>
              ) : (
                <>
                  This text shared almost no vocabulary with the trained TF-IDF model (all 3 cosine similarity scores
                  were near zero), so a simple keyword fallback was used instead — kept only for this edge case, not
                  the main method.
                </>
              )}
            </p>
          </div>
        )}
      </div>

      <aside>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Recent classifications</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">Nothing classified yet this session.</p>
        ) : (
          <ul className="space-y-2">
            {recent.map((r, i) => (
              <li key={i} className="rounded-lg border border-hairline bg-white p-3 text-xs">
                <span className="rounded bg-light-blue px-2 py-0.5 font-semibold text-deep-blue">{r.cluster}</span>
                <p className="mt-1.5 text-ink/80">{truncate(r.text, 90)}</p>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
