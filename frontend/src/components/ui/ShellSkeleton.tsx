import React from 'react';
import { Skeleton } from './Skeleton';

export const ShellSkeleton: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-background">
    <div className="max-w-2xl px-6">
      <Skeleton width="40%" height="40" className="text-3xl font-bold text-foreground" />
      <Skeleton width="60%" height="20" className="mt-4 text-muted-foreground" />
      <div className="mt-8 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-6">
            <Skeleton width="40%" height="24" className="text-lg font-semibold text-foreground" />
            <Skeleton width="70%" height="18" className="mt-2 text-muted-foreground" />
            <Skeleton width="100%" height="96" className="mt-4 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

ShellSkeleton.displayName = 'ShellSkeleton';

export default ShellSkeleton;
