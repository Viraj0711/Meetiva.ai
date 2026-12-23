import React from 'react';

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
  variant?: 'default' | 'success' | 'warning' | 'destructive' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  indicatorClassName?: string;
}

const sizeClasses = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
};

const variantColors = {
  default: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
  accent: 'bg-accent',
};

export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ value = 0, max = 100, variant = 'default', size = 'md', showLabel = false, className = '', indicatorClassName = '', ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    return (
      <div ref={ref} className={`w-full ${className}`} {...props}>
        <div className="flex items-center justify-between mb-1.5">
          {showLabel && (
            <span className="text-xs font-medium text-foreground">
              {Math.round(percentage)}%
            </span>
          )}
        </div>
        <div
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
          className={`
            w-full bg-muted rounded-full overflow-hidden
            ${sizeClasses[size]}
          `}
        >
          <div
            className={`
              h-full rounded-full transition-all duration-300 ease-out
              ${variantColors[variant]}
              ${indicatorClassName}
            `}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  }
);

Progress.displayName = 'Progress';