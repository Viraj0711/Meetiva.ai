import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  padding?: boolean;
  hover?: boolean;
  style?: React.CSSProperties;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ children, className = '', onClick, padding = true, hover = false }, ref) => {
    const [isHovered, setIsHovered] = React.useState(false);
    const isInteractive = onClick || hover;

    return (
      <div
        ref={ref}
        onClick={onClick}
        onMouseEnter={() => isInteractive && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`
          bg-card border border-border rounded-2xl
          ${padding ? 'p-6' : ''}
          ${isInteractive ? 'cursor-pointer' : ''}
          ${hover ? 'hover-lift transition-shadow duration-normal ease-out' : ''}
          ${className}
        `}
        style={{
          boxShadow: isHovered
            ? '0 4px 12px rgba(0,0,0,0.05), 0 12px 24px rgba(124,58,237,0.12)'
            : '0 1px 2px rgba(0,0,0,0.03), 0 1px 4px rgba(124,58,237,0.05)',
          borderColor: isHovered ? 'rgba(124,58,237,0.3)' : undefined,
          transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
          transition: 'box-shadow var(--duration-normal) var(--ease-out), transform var(--duration-normal) var(--ease-out), border-color var(--duration-normal) var(--ease-out)',
        }}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`flex flex-col space-y-1.5 ${className}`} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className = '', ...props }, ref) => (
    <h3
      ref={ref}
      className={`font-display font-semibold text-foreground tracking-tight ${className}`}
      {...props}
    />
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className = '', ...props }, ref) => (
    <p ref={ref} className={`text-sm text-muted-foreground ${className}`} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`pt-0 ${className}`} {...props} />
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`flex items-center mt-4 pt-4 border-t border-border ${className}`} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';