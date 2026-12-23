import React from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

type ToastType = 'default' | 'success' | 'warning' | 'destructive' | 'info';

const typeStyles: Record<ToastType, { bg: string; border: string; icon: React.ReactNode; text: string }> = {
  default: {
    bg: 'bg-card',
    border: 'border-border',
    icon: <Info className="text-primary" />,
    text: 'text-foreground',
  },
  success: {
    bg: 'bg-success/5',
    border: 'border-success/30',
    icon: <CheckCircle className="text-success" />,
    text: 'text-success',
  },
  warning: {
    bg: 'bg-warning/5',
    border: 'border-warning/30',
    icon: <AlertTriangle className="text-warning" />,
    text: 'text-warning',
  },
  destructive: {
    bg: 'bg-destructive/5',
    border: 'border-destructive/30',
    icon: <AlertCircle className="text-destructive" />,
    text: 'text-destructive',
  },
  info: {
    bg: 'bg-accent/5',
    border: 'border-accent/30',
    icon: <Info className="text-accent" />,
    text: 'text-accent',
  },
};

export interface ToastProps {
  id: string;
  title?: string;
  description?: string;
  type?: ToastType;
  duration?: number;
  onClose: (id: string) => void;
  action?: React.ReactNode;
}

export const Toast: React.FC<ToastProps> = ({
  id,
  title,
  description,
  type = 'default',
  duration = 5000,
  onClose,
  action,
}) => {
  const [isVisible, setIsVisible] = React.useState(true);
  const { bg, border, icon, text } = typeStyles[type];

  React.useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(() => onClose(id), 200);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [id, duration, onClose]);

  if (!isVisible) return null;

  return (
    <div
      className={`
        flex items-start gap-3 p-4 rounded-xl border shadow-elevation-3
        animate-slide-up
        ${bg} ${border} ${text}
      `}
      role="alert"
      aria-live="polite"
    >
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        {title && <h4 className="font-semibold text-sm">{title}</h4>}
        {description && <p className="text-sm mt-0.5 opacity-90">{description}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
      <button
        onClick={() => {
          setIsVisible(false);
          setTimeout(() => onClose(id), 200);
        }}
        className="flex-shrink-0 p-1 rounded-lg hover:bg-black/5 transition-colors"
        aria-label="Dismiss"
      >
        <X size={16} className="opacity-50 hover:opacity-100" />
      </button>
    </div>
  );
};

Toast.displayName = 'Toast';

export default Toast;