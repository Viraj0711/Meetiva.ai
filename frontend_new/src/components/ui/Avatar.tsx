import React from 'react';
import { cn } from '@/lib/cn';

export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const sizeClasses: Record<Size, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-14 h-14 text-lg',
};

const colorClasses = [
  'bg-[var(--color-accent)] text-[var(--color-accent-ink)]',
  'bg-[color-mix(in_oklab,var(--color-success)22%,transparent)] text-[var(--color-success)]',
  'bg-[color-mix(in_oklab,var(--color-error)22%,transparent)] text-[var(--color-error)]',
  'bg-[var(--color-paper-3)] text-[var(--color-ink-2)] border border-[var(--color-rule-2)]',
];

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name?: string;
  src?: string;
  alt?: string;
  size?: Size;
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ name, src, alt, size = 'md', className = '', ...props }, ref) => {
    const getInitials = (n: string) => n.split(' ').map((p) => p[0]).join('').toUpperCase().slice(0, 2);
    let hash = 0;
    const safeName = name ?? '';
    for (let i = 0; i < safeName.length; i++) {
      hash = (safeName.charCodeAt(i) + ((hash << 5) - hash)) | 0;
    }
    const colorClass = src ? '' : colorClasses[Math.abs(hash) % colorClasses.length];

    return (
      <div
        ref={ref}
        className={cn('rounded-[var(--radius-pill)] flex items-center justify-center font-semibold text-ink overflow-hidden', sizeClasses[size], colorClass, className)}
        {...props}
      >
        {src ? (
          <img src={src} alt={(alt || name) ?? 'Avatar'} className="w-full h-full object-cover" />
        ) : (
          name ? getInitials(name) : '?'
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';
