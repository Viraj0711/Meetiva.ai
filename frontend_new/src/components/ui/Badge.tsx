import React from 'react';
import { cn } from '@/lib/cn';

export type Variant = 'default' | 'secondary' | 'success' | 'destructive' | 'outline' | 'accent';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: Variant;
  size?: 'sm' | 'md';
}

const variantStyles: Record<Variant, string> = {
  default: 'bg-[var(--color-paper-2)] text-[var(--color-ink-2)] border border-[var(--color-rule-2)]',
  secondary: 'bg-[var(--color-paper-3)] text-[var(--color-ink-2)] border border-[var(--color-rule)]',
  success: 'bg-[color-mix(in_oklab,var(--color-success)10%,transparent)] text-[var(--color-success)] border border-[color-mix(in_oklab,var(--color-success)20%,transparent)]',
  destructive: 'bg-[color-mix(in_oklab,var(--color-error)10%,transparent)] text-[var(--color-error)] border border-[color-mix(in_oklab,var(--color-error)20%,transparent)]',
  outline: 'bg-transparent text-[var(--color-ink)] border border-[var(--color-rule)]',
  accent: 'bg-[color-mix(in_oklab,var(--color-accent)10%,transparent)] text-[var(--color-accent)] border border-[color-mix(in_oklab,var(--color-accent)20%,transparent)]',
};

const sizeClasses = { sm: 'px-2 py-0.5 text-[10px]', md: 'px-2.5 py-1 text-xs' };

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className = '', variant = 'default', size = 'md', children, ...props }, ref) => (
    <span
      ref={ref}
      className={cn('inline-flex items-center font-semibold rounded-[var(--radius-pill)] border whitespace-nowrap', sizeClasses[size], variantStyles[variant], className)}
      {...props}
    >
      {children}
    </span>
  )
);

Badge.displayName = 'Badge';
