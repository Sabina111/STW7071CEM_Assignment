import type { Category, ClusterPoint } from '@/lib/clustering/engine';

// Distinct hues per category (blue/amber/green) — separate from the site's
// navy/deep-blue brand palette on purpose, since 3 shades of blue wouldn't be
// distinguishable as categories in a scatter plot.
const COLORS: Record<Category, string> = {
  Economics: '#1F4E79',
  Entertainment: '#B45309',
  Politics: '#047857',
};

const WIDTH = 640;
const HEIGHT = 360;
const PAD = 22;

export default function ClusterVisualization({ points }: { points: ClusterPoint[] }) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const scaleX = (x: number) => PAD + ((x - minX) / (maxX - minX || 1)) * (WIDTH - 2 * PAD);
  const scaleY = (y: number) => PAD + ((y - minY) / (maxY - minY || 1)) * (HEIGHT - 2 * PAD);

  const categories = Object.keys(COLORS) as Category[];
  const centroids2D = categories.map((cat) => {
    const own = points.filter((p) => p.trueCategory === cat);
    const cx = own.reduce((s, p) => s + p.x, 0) / (own.length || 1);
    const cy = own.reduce((s, p) => s + p.y, 0) / (own.length || 1);
    return { cat, x: scaleX(cx), y: scaleY(cy) };
  });

  const misclassified = points.filter((p) => !p.correct).length;

  return (
    <div>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Scatter plot of ${points.length} documents projected to 2D via PCA, coloured by true category, with a cross marking each category's centroid. ${misclassified} points are ringed in red to show where the K-Means cluster disagreed with the document's known category.`}
          className="w-full max-w-2xl"
        >
          <title>Document clusters (2D PCA projection)</title>
          <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="#F8FAFC" rx={8} />
          {points.map((p, i) => (
            <circle
              key={i}
              cx={scaleX(p.x)}
              cy={scaleY(p.y)}
              r={4}
              fill={COLORS[p.trueCategory]}
              fillOpacity={p.correct ? 0.7 : 0.35}
              stroke={p.correct ? 'none' : '#DC2626'}
              strokeWidth={p.correct ? 0 : 1.25}
            />
          ))}
          {centroids2D.map(({ cat, x, y }) => (
            <g key={cat}>
              <line x1={x - 9} y1={y} x2={x + 9} y2={y} stroke={COLORS[cat]} strokeWidth={2.5} />
              <line x1={x} y1={y - 9} x2={x} y2={y + 9} stroke={COLORS[cat]} strokeWidth={2.5} />
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
        {categories.map((cat) => (
          <span key={cat} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[cat] }} />
            {cat}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="text-sm leading-none">✛</span>
          category centroid
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-red-600 bg-transparent" />
          ring = cluster disagreed with true category ({misclassified}/{points.length})
        </span>
      </div>
    </div>
  );
}
