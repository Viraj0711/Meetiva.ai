import React from 'react';

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width = '100%',
  height = '1em',
}) => (
  <div
    className={`animate-pulse rounded-md bg-muted ${className}`}
    style={{ width, height }}
  />
);

Skeleton.displayName = 'Skeleton';

export default Skeleton;
