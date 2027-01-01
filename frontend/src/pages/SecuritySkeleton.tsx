import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export const SecuritySkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/80 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="w-11 h-11 rounded-lg" />
            <div>
              <Skeleton width="140" height="12" className="text-xs uppercase tracking-[0.28em] text-muted-foreground" />
              <Skeleton width="90" height="16" className="text-sm font-medium text-foreground" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton width="20" height="20" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" />
            <Skeleton width="100" height="16" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" />
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="rounded-xl border border-border bg-card p-8 lg:p-10">
          <div
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em]"
          >
            <Skeleton width="14" height="14" />
            <Skeleton width="120" height="14" />
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            <Skeleton width="70%" height="56" />
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
            <Skeleton width="60%" height="24" />
            <Skeleton width="40%" height="24" className="mt-2" />
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-border bg-muted p-4">
                <Skeleton width="100" height="12" className="text-xs uppercase tracking-[0.24em] text-muted-foreground" />
                <Skeleton width="60%" height="16" className="mt-2 text-sm font-semibold text-foreground" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((section) => (
            <div key={section} className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-start gap-4">
                <Skeleton width="11" height="11" className="rounded-lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <Skeleton width="40%" height="20" className="text-xl font-semibold text-foreground" />
                    <Skeleton width="32" height="20" className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold" />
                  </div>
                  <div className="mt-4 space-y-3">
                    {[1, 2, 3, 4].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border border-border bg-muted p-4 text-sm leading-7 text-muted-foreground"
                      >
                        <Skeleton width="90%" height="16" />
                        <Skeleton width="60%" height="16" className="mt-2" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-xl border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold text-foreground">
            <Skeleton width="40%" height="32" />
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            <Skeleton width="70%" height="20" />
            <Skeleton width="50%" height="20" className="mt-2" />
          </p>
          <div className="mt-6">
            <Skeleton width="80" height="20" className="inline-flex text-sm font-semibold transition-colors" />
          </div>
        </div>
      </div>
    </div>
  );
};

SecuritySkeleton.displayName = 'SecuritySkeleton';

export default SecuritySkeleton;
