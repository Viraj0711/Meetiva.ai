import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export const MeetingDetailSkeleton: React.FC = () => {
  return (
    <div className="px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <Skeleton width="140" height="32" className="rounded-lg" />
          <div className="flex items-center gap-3 mt-2">
            <Skeleton width="55%" height="36" className="text-3xl font-bold" />
            <Skeleton width="80" height="24" className="rounded-lg" />
          </div>
          <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
            <Skeleton width="120" height="16" />
            <Skeleton width="8" height="16" className="rounded-full" />
            <Skeleton width="100" height="16" />
            <Skeleton width="8" height="16" className="rounded-full" />
            <Skeleton width="140" height="16" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton width="130" height="32" className="rounded-lg" />
          <Skeleton width="120" height="32" className="rounded-lg" />
        </div>
      </div>

      {/* Stored recording / file */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Skeleton width="20" height="20" className="text-primary" />
            <Skeleton width="100" height="18" className="text-lg font-semibold" />
          </div>
          <Skeleton width="90" height="32" className="rounded-lg" />
        </div>
        <Skeleton width="100%" height="100" className="mt-4 rounded-lg" />
      </div>

      {/* Tabs */}
      <div className="border-b">
        <div className="flex gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width="90" height="32" className="pb-3 px-1 font-medium border-b-2" />
          ))}
        </div>
      </div>

      {/* Summary Tab */}
      <div className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <Skeleton width="100%" height="24" className="text-xl font-bold mb-4" />
          <Skeleton width="90%" height="100" className="mt-4 text-muted-foreground leading-relaxed" />
          <Skeleton width="100%" height="24" className="text-xl font-bold mt-6 mb-4" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start p-4 bg-white/[0.03] rounded-lg border border-white/10">
                <Skeleton width="32" height="32" className="rounded-full text-cyan-300 flex-shrink-0 mt-0.5" />
                <Skeleton width="70%" height="18" className="ml-3 text-muted-foreground" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transcript Tab */}
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton width="80" height="16" className="text-sm text-muted-foreground font-mono min-w-[80px]" />
                <div className="flex-1">
                  <Skeleton width="60" height="18" className="font-semibold text-primary mr-2" />
                  <Skeleton width="80%" height="18" className="text-muted-foreground" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tasks Tab */}
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Skeleton width="35%" height="20" className="text-lg font-semibold" />
                  <Skeleton width="60" height="24" className="rounded-lg" />
                </div>
                <Skeleton width="70%" height="16" className="text-sm text-muted-foreground mb-3" />
              </div>
              <div className="flex gap-2">
                <Skeleton width="60" height="32" className="rounded-lg" />
                <Skeleton width="80" height="32" className="rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

MeetingDetailSkeleton.displayName = 'MeetingDetailSkeleton';

export default MeetingDetailSkeleton;
