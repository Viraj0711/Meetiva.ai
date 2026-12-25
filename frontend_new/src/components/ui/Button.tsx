import React from 'react';
import { cn } from '@/lib/cn';

export type Size = 'sm' | 'md' | 'lg';
export type Variant = 'default' | 'primary' | 'destructive' | 'outline' | 'ghost' | 'link';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  size?: Size;
  variant?: Variant;
  isLoading?: boolean;
}

const sizeMap: Record<Size, string> = {
  sm: 'h-[36px] px-3 text-[var(--text-xs)]',
  md: 'h-[48px] px-4 text-[var(--text-sm)]',
  lg: 'h-[56px] px-6 text-[var(--text-lg)]',
};

const variantStyles: Record<Variant, string> = {
  default: 'bg-[var(--color-paper-2)] text-[var(--color-ink)] border border-[var(--color-rule)] hover:bg-[var(--color-paper-3)]',
  primary: 'bg-[var(--color-accent)] text-[var(--color-accent-ink)] hover:bg-[var(--color-accent-hi)]',
  destructive: 'bg-[var(--color-error)] text-white hover:bg-[color-mix(in_oklab,var(--color-error)90%,transparent)]',
  outline: 'border border-[var(--color-rule)] bg-transparent text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]',
  ghost: 'bg-transparent text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]',
  link: 'text-[var(--color-accent)] underline-offset-4 hover:underline px-0 h-auto',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, onClick, size = 'md', className = '', variant = 'primary', type = 'button', disabled, isLoading, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      onClick={isLoading ? undefined : onClick}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-card)] font-medium',
        sizeMap[size],
        variantStyles[variant],
        className,
      )}
      {...props}
    >
      {isLoading && (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
      )}
      {children}
    </button>
  )
);

Button.displayName = 'Button';
