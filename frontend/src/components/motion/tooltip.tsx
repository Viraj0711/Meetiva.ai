'use client';

import { useCallback, useRef, useState } from 'react';

interface TooltipProps {
  children: React.ReactElement;
  content: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
}

export function Tooltip({ children, content, side = 'top' }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  const show = useCallback(() => setVisible(true), []);
  const hide = useCallback(() => setVisible(false), []);

  const sideClasses: Record<string, string> = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-1.5',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-1.5',
    left: 'right-full top-1/2 -translate-y-1/2 -mr-1.5',
    right: 'left-full top-1/2 -translate-y-1/2 -ml-1.5',
  };

  const arrowClasses: Record<string, string> = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-transparent',
    bottom: '-bottom-px left-1/2 -translate-x-1/2 border-b-transparent',
    left: '-left-px top-1/2 -translate-y-1/2 border-l-transparent',
    right: '-right-px top-1/2 -translate-y-1/2 border-r-transparent',
  };

  return (
    <span
      ref={ref}
      onMouseEnter={show}
      onMouseLeave={hide}
      className="relative inline-block"
    >
      {children}
      {visible && (
        <span
          ref={ref}
          className={`
            absolute z-50 px-2 py-1.5 rounded-md text-xs font-medium
            bg-background text-foreground border border-border
            shadow-lg shadow-black/10 whitespace-nowrap animate-in fade-in zoom-in duration-100
            ${sideClasses[side]}
          `}
        >
          {content}
          <span
            className={`
              absolute w-2 h-2 rotate-45 bg-background border-t border-l border-border
              ${arrowClasses[side]}
            `}
          />
        </span>
      )}
    </span>
  );
}
