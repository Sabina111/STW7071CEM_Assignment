import type { Category } from '@/lib/clustering/engine';
import { cn } from '@/lib/utils';

export default function CosineScores({
  scores,
  predicted,
}: {
  scores: Record<Category, number>;
  predicted: Category;
}) {
  const entries = (Object.entries(scores) as [Category, number][]).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-2.5">
      {entries.map(([cat, score]) => {
        const isTop = cat === predicted;
        const widthPct = Math.max(2, Math.min(100, score * 100));
        return (
          <div key={cat}>
            <div className="flex items-center justify-between text-xs">
              <span className={cn('font-medium', isTop ? 'text-deep-blue' : 'text-muted')}>
                {cat}
                {isTop && <span className="ml-1.5 font-normal">← highest cosine similarity</span>}
              </span>
              <span className="tabular-nums text-muted">{score.toFixed(3)}</span>
            </div>
            <div className="mt-1 h-1.5 w-full rounded-full bg-hairline">
              <div
                className={cn('h-1.5 rounded-full', isTop ? 'bg-deep-blue' : 'bg-muted/50')}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
