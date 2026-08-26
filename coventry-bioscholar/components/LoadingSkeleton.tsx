interface LoadingSkeletonProps {
  count?: number;
}

export default function LoadingSkeleton({ count = 5 }: LoadingSkeletonProps) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading results">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-lg border border-hairline bg-white p-5">
          <div className="h-4 w-3/4 rounded bg-hairline" />
          <div className="mt-2 h-3 w-1/2 rounded bg-hairline" />
          <div className="mt-3 h-3 w-full rounded bg-hairline" />
          <div className="mt-1.5 h-3 w-5/6 rounded bg-hairline" />
          <div className="mt-4 flex gap-3">
            <div className="h-3 w-20 rounded bg-hairline" />
            <div className="h-3 w-24 rounded bg-hairline" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
