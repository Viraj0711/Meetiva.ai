import React from 'react';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-14 h-14 text-lg',
  '2xl': 'w-18 h-18 text-xl',
};

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name?: string;
  src?: string;
  alt?: string;
  size?: AvatarSize;
  fallbackColor?: string;
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ name, src, alt, size = 'md', className = '', fallbackColor, ...props }, ref) => {
    const getInitials = (name: string) => {
      return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    };

    const getColor = (name: string) => {
      if (fallbackColor) return fallbackColor;
      const colors = [
        'bg-primary',
        'bg-secondary',
        'bg-accent',
        'bg-success',
        'bg-warning',
        'bg-destructive',
        'bg-chart-6',
        'bg-chart-7',
        'bg-chart-8',
      ];
      let hash = 0;
      for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
      }
      return colors[Math.abs(hash) % colors.length];
    };

    const colorClass = src ? '' : getColor(name || 'User');

    return (
      <div
        ref={ref}
        className={`
          rounded-full flex items-center justify-center font-display font-semibold text-primary-foreground
          ${sizeClasses[size]}
          ${colorClass}
          ${className}
        `}
        {...props}
      >
        {src ? (
          <img
            src={src}
            alt={alt || name || 'Avatar'}
            className="rounded-full object-cover w-full h-full"
          />
        ) : (
          name ? getInitials(name) : '?'
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

export const AvatarImage = React.forwardRef<HTMLImageElement, React.ImgHTMLAttributes<HTMLImageElement>>(
  ({ className = '', ...props }, ref) => (
    <img ref={ref} className={`rounded-full object-cover ${className}`} {...props} />
  )
);
AvatarImage.displayName = 'AvatarImage';

export const AvatarFallback = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`rounded-full flex items-center justify-center font-display font-semibold text-primary-foreground ${className}`} {...props} />
  )
);
AvatarFallback.displayName = 'AvatarFallback';