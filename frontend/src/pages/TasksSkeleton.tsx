import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export const TasksSkeleton: React.FC = () => {
  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-5xl mx-auto p-7">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex justify-between items-center">
            <div>
              <Skeleton width="35%" height="40" className="text-3xl font-bold" />
              <Skeleton width="60%" height="20" className="mt-2 text-muted-foreground" />
            </div>
            <Skeleton width="110" height="36" className="rounded-lg" />
          </div>

          {/* Filters */}
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex gap-2 items-center justify-between flex-wrap">
              <div className="flex gap-2">
                {[1, 2].map((i) => (
                  <Skeleton key={i} width="150" height="36" className="rounded-lg" />
                ))}
              </div>
              <div className="flex gap-2">
                <Skeleton width="80" height="28" className="rounded text-sm font-medium" />
                <Skeleton width="80" height="28" className="rounded text-sm font-medium" />
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Skeleton width="120" height="14" className="text-sm font-medium text-muted-foreground" />
                    <Skeleton width="60" height="28" className="mt-2 text-2xl font-bold" />
                  </div>
                  <Skeleton width="40" height="40" className="bg-muted/50 rounded-lg" />
                </div>
              </div>
            ))}
          </div>

          {/* Filters card */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="grid gap-4 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i}>
                  <Skeleton width="100%" height="18" className="text-sm font-medium text-foreground mb-2" />
                  <Skeleton width="100%" height="40" className="rounded-md" />
                </div>
              </div>
            ))}
          </div>

          {/* Tasks List */}
          <div className="space-y-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl border border-l-4 border-l-red-500 border border-card p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Skeleton width="35%" height="20" className="font-semibold" />
                      <Skeleton width="60" height="24" className="rounded-lg" />
                    </div>
                    <Skeleton width="70%" height="16" className="text-sm text-muted-foreground mb-2" />
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <Skeleton width="140" height="16" />
                      <Skeleton width="120" height="16" />
                      <Skeleton width="100" height="16" />
                    </div>
                  </div>
                  <Skeleton width="70" height="32" className="rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

TasksSkeleton.displayName = 'TasksSkeleton';

export default TasksSkeleton;
