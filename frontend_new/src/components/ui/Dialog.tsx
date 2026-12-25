import React, { createContext, useContext, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface DialogContextType {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DialogContext = createContext<DialogContextType | null>(null);

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({ open, onOpenChange, children }) => (
  <DialogContext.Provider value={{ open, onOpenChange }}>
    {children}
  </DialogContext.Provider>
);

export interface DialogTriggerProps {
  children: React.ReactNode;
}

export const DialogTrigger: React.FC<DialogTriggerProps> = ({ children }) => {
  const { onOpenChange } = useContext(DialogContext) || { onOpenChange: () => {} };
  return (
    <button type="button" onClick={() => onOpenChange(true)} className="inline-flex items-center">
      {children}
    </button>
  );
};

DialogTrigger.displayName = 'DialogTrigger';

const DialogPortal: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  createPortal(<div>{children}</div>, document.body);

export interface DialogOverlayProps {
  className?: string;
  onClick?: () => void;
  children?: React.ReactNode;
}

export const DialogOverlay: React.FC<DialogOverlayProps> = ({ className = '', onClick, children }) => (
  <div
    className={cn('fixed inset-0 z-[100] bg-[color-mix(in_oklab,var(--color-ink)40%,transparent)]', className)}
    onClick={onClick}
  >
    {children}
  </div>
);

DialogOverlay.displayName = 'DialogOverlay';

export interface DialogContentProps {
  className?: string;
  onClose?: () => void;
  children: React.ReactNode;
}

export const DialogContent: React.FC<DialogContentProps> = ({ className = '', onClose, children }) => {
  const { open, onOpenChange } = useContext(DialogContext) || { open: false, onOpenChange: () => {} };

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
        onClose?.();
      }
    },
    [onOpenChange, onClose],
  );

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  return (
    <DialogPortal>
      <DialogOverlay onClick={() => { onOpenChange(false); onClose?.(); }} />
      <div
        className={cn('fixed inset-0 z-[101] flex items-center justify-center p-4', className)}
        onKeyDown={handleKeyDown}
        role="dialog"
        aria-modal="true"
      >
        {children}
        <button
          type="button"
          onClick={() => { onOpenChange(false); onClose?.(); }}
          className="absolute top-4 right-4 p-1 rounded-[var(--radius-card)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>
    </DialogPortal>
  );
};

DialogContent.displayName = 'DialogContent';

export interface DialogHeaderProps {
  className?: string;
  children: React.ReactNode;
}
export const DialogHeader: React.FC<DialogHeaderProps> = ({ className = '', children }) => (
  <div className={cn('flex flex-col space-y-1.5', className)}>{children}</div>
);
DialogHeader.displayName = 'DialogHeader';

export interface DialogTitleProps {
  className?: string;
  children: React.ReactNode;
}
export const DialogTitle: React.FC<DialogTitleProps> = ({ className = '', children }) => (
  <h2 className={cn('font-semibold text-ink text-lg', className)}>{children}</h2>
);
DialogTitle.displayName = 'DialogTitle';

export interface DialogDescriptionProps {
  className?: string;
  children: React.ReactNode;
}
export const DialogDescription: React.FC<DialogDescriptionProps> = ({ className = '', children }) => (
  <p className={cn('text-sm text-[var(--color-ink-2)]', className)}>{children}</p>
);
DialogDescription.displayName = 'DialogDescription';

export interface DialogFooterProps {
  className?: string;
  children: React.ReactNode;
}
export const DialogFooter: React.FC<DialogFooterProps> = ({ className = '', children }) => (
  <div className={cn('flex items-center justify-end gap-3 mt-6', className)}>{children}</div>
);
DialogFooter.displayName = 'DialogFooter';
