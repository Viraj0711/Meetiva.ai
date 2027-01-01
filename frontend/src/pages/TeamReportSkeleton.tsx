import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export const TeamReportSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Skeleton width="40%" height="40" className="text-3xl font-bold text-foreground" />
        <Skeleton width="60%" height="20" className="mt-2 text-foreground/60" />
      </div>

      {/* Team Statistics */}
      <div className="grid gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-6">
            <Skeleton width="140" height="14" className="text-sm font-medium text-foreground/50 mb-2" />
            <Skeleton width="60" height="40" className="mt-2 text-3xl font-bold text-foreground" />
            <Skeleton width="100%" height="16" className="mt-2 text-xs text-foreground/40" />
          </div>
        ))}
      </div>

      {/* Top Participants */}
      <div className="rounded-xl border border-border bg-card p-6">
        <Skeleton width="40%" height="28" className="text-xl font-semibold text-foreground mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton width="32" height="32" className="rounded-full text-cyan-300" />
                <Skeleton width="100" height="18" className="font-medium text-foreground" />
              </div>
              <div className="text-right">
                <Skeleton width="60" height="18" className="font-semibold text-foreground" />
                <Skeleton width="100" height="14" className="mt-1 text-xs text-foreground/40" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Team Members List */}
      <div>
        <Skeleton width="40%" height="28" className="text-xl font-semibold text-foreground mb-4" />
        <div className="grid gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <Skeleton width="40%" height="20" className="text-lg font-semibold text-foreground" />
                  <Skeleton width="60%" height="16" className="mt-1 text-xs text-foreground/40" />
                </div>
                <div className="text-right">
                  <Skeleton width="60" height="16" className="text-sm text-foreground/60" />
                  <Skeleton width="60" height="16" className="mt-1 text-sm text-foreground/60" />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-4 mb-4">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="bg-muted/50 border border-border rounded-lg p-3">
                    <Skeleton width="40%" height="12" className="text-xs text-foreground/50 mb-1" />
                    <Skeleton width="40" height="28" className="text-2xl font-bold" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

TeamReportSkeleton.displayName = 'TeamReportSkeleton';

export default TeamReportSkeleton;
