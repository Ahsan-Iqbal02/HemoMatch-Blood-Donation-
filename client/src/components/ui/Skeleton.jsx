// Grey placeholder shapes with a moving shine, shown while a page loads.
//   <Skeleton className="h-6 w-40" />
export default function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-shimmer rounded-xl bg-[linear-gradient(90deg,var(--color-gray-100)_25%,var(--color-gray-200)_50%,var(--color-gray-100)_75%)] bg-[length:200%_100%] ${className}`}
    />
  );
}

// A whole-page placeholder in the shape of a dashboard (banner, stats, two cards).
export function PageSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-44 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}
