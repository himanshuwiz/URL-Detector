import { X, CheckCircle, AlertCircle, Info, XCircle } from 'lucide-react'
import { useEffect } from 'react'
import clsx from 'clsx'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastProps {
  message: string
  type?: ToastType
  onClose: () => void
  duration?: number
}

export default function Toast({ message, type = 'info', onClose, duration = 5000 }: ToastProps) {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(onClose, duration)
      return () => clearTimeout(timer)
    }
  }, [duration, onClose])

  const iconMap = {
    success: CheckCircle,
    error: XCircle,
    info: Info,
    warning: AlertCircle,
  }

  const colorMap = {
    success: 'bg-safe-light border-safe text-safe-dark',
    error: 'bg-malicious-light border-malicious text-malicious-dark',
    info: 'bg-blue-50 border-blue-500 text-blue-700',
    warning: 'bg-suspicious-light border-suspicious text-suspicious-dark',
  }

  const Icon = iconMap[type]

  return (
    <div
      className={clsx(
        'fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg max-w-md animate-in slide-in-from-bottom-5',
        colorMap[type]
      )}
      role="alert"
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      <p className="flex-1 text-sm font-medium">{message}</p>
      <button
        onClick={onClose}
        className="flex-shrink-0 hover:opacity-70 transition-opacity"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

