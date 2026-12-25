import React from 'react';
import { cn } from '@/lib/cn';

interface ToggleProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  description?: string;
}

export const Toggle = React.forwardRef<HTMLInputElement, ToggleProps>(
  ({ label, description, className = '', id, ...props }, ref) => {
    const toggleId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className={cn('flex items-center justify-between', className)}>
        <div>
          {label && (
            <label htmlFor={toggleId} className="block">
              <p className="font-medium text-ink">{label}</p>
              {description && <p className="text-sm text-ink-2">{description}</p>}
            </label>
          )}
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            ref={ref}
            type="checkbox"
            id={toggleId}
            className="sr-only peer"
            {...props}
          />
          <div
            className={cn(
              'w-11 h-6 bg-paper-2 rounded-full border border-rule-2 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-focus peer-focus:ring-offset-2 peer-focus:ring-offset-paper',
              'after:content-[""] after:absolute after:top-[2px] after:left-[2px] after:bg-paper after:border after:border-rule after:rounded-full after:h-5 after:w-5 after:transition-colors',
              'peer-checked:after:translate-x-full peer-checked:after:border-paper peer-checked:bg-accent',
            )}
          />
        </label>
      </div>
    );
  }
);

Toggle.displayName = 'Toggle';
