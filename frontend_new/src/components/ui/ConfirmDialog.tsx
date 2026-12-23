import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

interface ConfirmDialogProps {
  open?: boolean;
  isOpen?: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  variant?: 'default' | 'destructive';
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  isOpen,
  onOpenChange,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'default',
  isLoading = false,
}) => {
  const isDialogOpen = open ?? isOpen ?? false;
  if (!isDialogOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onOpenChange(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onOpenChange(false);
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
    onCancel?.();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" />
      <Card className="w-full max-w-md" padding={false}>
        <div className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 id="confirm-dialog-title" className="font-semibold text-ink text-lg">
                {title}
              </h2>
              {description && (
                <p id="confirm-dialog-description" className="text-ink-2 text-sm mt-1.5">
                  {description}
                </p>
              )}
            </div>
            <button
              onClick={handleCancel}
              className="p-1 rounded-lg text-ink-2 hover:text-ink hover:bg-paper-2 transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
          <div className="flex items-center justify-end gap-3 mt-6">
            <Button variant="ghost" onClick={handleCancel} disabled={isLoading}>
              {cancelText}
            </Button>
            <Button
              variant={variant === 'destructive' ? 'destructive' : 'primary'}
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
              isLoading={isLoading}
            >
              {confirmText}
            </Button>
          </div>
        </div>
      </Card>
    </div>,
    document.body,
  );
};

ConfirmDialog.displayName = 'ConfirmDialog';
