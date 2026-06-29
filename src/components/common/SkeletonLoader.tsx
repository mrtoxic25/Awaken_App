interface SkeletonLoaderProps {
  className?: string;
  count?: number;
}

export const SkeletonLoader = ({ className = "h-4 w-full", count = 1 }: SkeletonLoaderProps) => {
  return (
    <>
      {[...Array(count)].map((_, i) => (
        <div key={i} className={`skeleton ${className}`} />
      ))}
    </>
  );
};

export const SkeletonCard = () => (
  <div className="glass p-4 space-y-3">
    <SkeletonLoader className="h-6 w-1/3" />
    <SkeletonLoader className="h-4 w-full" count={2} />
    <SkeletonLoader className="h-8 w-1/4" />
  </div>
);

export const SkeletonGrid = ({ cols = 3 }: { cols?: number }) => (
  <div className={`grid grid-cols-1 sm:grid-cols-${cols} gap-4`}>
    {[...Array(cols)].map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);
