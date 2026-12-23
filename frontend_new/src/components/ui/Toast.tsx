import React, { useCallback, useEffect, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ToastType = 'default' | 'success' | 'warning' | 'destructive'

export interface ToastProps {
  id: string
  title?: string
  description?: string
  type?: ToastType
  duration?: number
  onClose: (id: string) => void
  action?: React.ReactNode
}

const typeIcons: Record<ToastType, React.ReactNode> = {
  default: <Info />,
  success: <CheckCircle />,
  warning: <AlertTriangle />,
  destructive: <AlertCircle />,
}

const typeColors: Record<ToastType, string> = {
  default: 'border-[var(--color-rule-2)] text-[var(--color-ink)]',
  success: 'border-[var(--color-success)] text-[var(--color-success)]',
  warning: 'border-[var(--color-accent)] text-[var(--color-accent)]',
  destructive: 'border-[var(--color-error)] text-[var(--color-error)]',
}

export const Toast = ({
  id,
  title,
  description,
  type = 'default',
  duration = 5000,
  onClose,
  action,
}: ToastProps) => {
  const [isVisible, setIsVisible] = useState(true)
  const color = typeColors[type]
  const icon = typeIcons[type]

  const handleClose = useCallback(() => {
    setIsVisible(false)
    setTimeout(() => onClose(id), 220)
  }, [id, onClose])

  useEffect(() => {
    if (duration <= 0) return
    const timer = setTimeout(handleClose, duration)
    return () => clearTimeout(timer)
  }, [duration, handleClose])

  if (!isVisible) return null

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        'flex items-start gap-3 p-[20px] rounded-[var(--radius-card)] border text-sm transition-opacity duration-[220ms]',
        color,
        isVisible ? 'opacity-100' : 'opacity-0'
      )}
    >
      <div className="flex-shrink-0 mt-[2px]">{icon}</div>
      <div className="flex-1 min-w-0">
        {title && <h3 className="font-medium">{title}</h3>}
        {description && <p className="mt-[2px] text-[var(--color-ink-2)]">{description}</p>}
        {action && <div className="mt-[12px]">{action}</div>}
      </div>
      <button
        type="button"
        onClick={handleClose}
        aria-label="Dismiss"
        className="flex-shrink-0 p-[6px] rounded-[var(--radius-card)] hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
      >
        <X size={18} />
      </button>
    </div>
  )
}

Toast.displayName = 'Toast'
