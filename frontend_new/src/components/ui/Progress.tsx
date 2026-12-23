import React from 'react';
import { cn } from '@/lib/cn';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
  variant?: 'default' | 'success' | 'destructive' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  indicatorClassName?: string;
}

const sizeClasses = { sm: 'h-[2px]', md: 'h-[4px]', lg: 'h-[6px]' };

const variantColors = { default: 'bg-[var(--color-accent)]', success: 'bg-[var(--color-success)]', destructive: 'bg-[var(--color-error)]', accent: 'bg-[var(--color-accent)]' };

export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ value = 0, max = 100, variant = 'default', size = 'md', showLabel = false, className = '', indicatorClassName = '', ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        {showLabel && (
          <span className="text-[var(--text-xs)] font-medium text-[var(--color-ink)]">{Math.round(percentage)}%</span>
        )}
        <div
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
          className={cn('w-full bg-[var(--color-muted)] rounded-[var(--radius-pill)] overflow-hidden', sizeClasses[size])}
        >
          <div
            className={cn('h-full rounded-[var(--radius-pill)]', variantColors[variant], indicatorClassName)}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  }
);

Progress.displayName = 'Progress';
