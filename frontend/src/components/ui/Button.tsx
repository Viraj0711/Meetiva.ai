import React from 'react';

type Size = 'sm' | 'md' | 'lg';

const sizeMap: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs h-8',
  md: 'px-4 py-2 text-sm h-10',
  lg: 'px-6 py-3 text-base h-12',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  size?: Size;
  variant?: 'default' | 'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive' | 'link' | 'info' | 'warning';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, onClick, size = 'md', className = '', variant = 'primary', type = 'button', disabled, isLoading, title, ...props }, ref) => {
    const content = (
      <>
        {isLoading && (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
        )}
        {children}
      </>
    );

    const baseClasses = 'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

    const variants = {
      default: 'bg-primary text-primary-foreground hover:bg-primary-hover/90 active:scale-[0.985] shadow-sm shadow-primary/20',
      primary: 'bg-primary text-primary-foreground hover:bg-primary-hover/90 active:scale-[0.985] shadow-sm shadow-primary/20',
      secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary-muted active:scale-[0.985] border border-border',
      ghost: 'text-foreground hover:bg-muted active:scale-[0.985]',
      outline: 'border-2 border-primary text-primary bg-transparent hover:bg-primary-muted active:scale-[0.985]',
      destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-[0.985] shadow-sm shadow-destructive/20',
      link: 'text-primary underline-offset-2 hover:underline px-0 h-auto',
      info: 'bg-accent text-accent-foreground hover:bg-accent-hover/90 active:scale-[0.985] shadow-sm shadow-accent/20',
      warning: 'bg-warning text-warning-foreground hover:bg-warning/90 active:scale-[0.985] shadow-sm shadow-warning/20',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        onClick={isLoading ? undefined : onClick}
        title={title}
        className={`${baseClasses} ${variants[variant]} ${sizeMap[size]} ${className}`}
        {...props}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = 'Button';