import { cn } from '@/lib/cn'
import { Toast, type ToastProps } from './Toast'

export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'

export interface ToastContainerProps {
  toasts: ToastProps[]
  onClose: (id: string) => void
  position?: ToastPosition
}

const positionClasses: Record<ToastPosition, string> = {
  'top-right': 'top-[24px] right-[24px]',
  'top-left': 'top-[24px] left-[24px]',
  'bottom-right': 'bottom-[24px] right-[24px]',
  'bottom-left': 'bottom-[24px] left-[24px]',
}

export const ToastContainer = ({ toasts, onClose, position = 'top-right' }: ToastContainerProps) => {
  if (toasts.length === 0) return null
  return (
    <div
      className={cn('fixed z-[var(--z-toast)] flex flex-col gap-[16px] pointer-events-none', positionClasses[position])}
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto w-full max-w-[400px]">
          <Toast {...toast} onClose={onClose} />
        </div>
      ))}
    </div>
  )
}

ToastContainer.displayName = 'ToastContainer'
