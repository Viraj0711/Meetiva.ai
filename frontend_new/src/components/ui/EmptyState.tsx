import React from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => (
  <div className={cn('flex flex-col items-center justify-center text-center py-12 px-4', className)}>
    {icon ? (
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-paper-3">
        <span className="text-2xl text-ink-2">{icon}</span>
      </div>
    ) : null}

    <h3 className="font-semibold text-ink text-lg mb-2">{title}</h3>
    {description && <p className="text-muted text-sm max-w-sm mb-6">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

EmptyState.displayName = 'EmptyState';
