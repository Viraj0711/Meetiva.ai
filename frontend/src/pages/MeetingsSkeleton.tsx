import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export const MeetingsSkeleton: React.FC = () => {
  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-5xl mx-auto p-6 lg:p-8">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <Skeleton width="40%" height="28" className="font-display font-bold text-foreground" />
              <Skeleton width="70%" height="20" className="mt-2 text-muted-foreground" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton width="100" height="36" className="rounded-lg" />
            </div>
          </div>

          {/* Filters */}
          <div className="rounded-xl border border-border bg-card p-4 lg:p-6">
            <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton width="140" height="34" className="rounded-lg" />
                  <Skeleton width="70%" height="8" className="text-muted-foreground" />
                </div>
              ))}
            </div>
          </div>

          {/* Meetings List */}
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} width="40" height="36" className="rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const CardSkeleton: React.FC = () => (
  <div className="rounded-xl border border-border bg-card p-0 hover-lift" style={{ boxShadow: 'none' }}>
    <div className="p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <Skeleton width="40%" height="20" className="font-display font-semibold text-foreground" />
            <Skeleton width="60" height="24" className="rounded-lg" />
          </div>
          <div className="grid gap-2 md:grid-cols-3 text-sm text-muted-foreground mb-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} width="40%" height="16" className="flex-shrink-0" />
            ))}
          </div>
          <Skeleton width="60%" height="16" className="text-sm text-muted-foreground line-clamp-2 mb-4" />
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} width="90" height="32" className="rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

MeetingsSkeleton.displayName = 'MeetingsSkeleton';

export default MeetingsSkeleton;
