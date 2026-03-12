import type { AnalysisCheck } from '../types'
import { CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react'
import clsx from 'clsx'

interface CheckTimelineProps {
  checks: AnalysisCheck[]
}

export default function CheckTimeline({ checks }: CheckTimelineProps) {
  const getStatusIcon = (status: AnalysisCheck['status']) => {
    switch (status) {
      case 'passed':
        return CheckCircle
      case 'failed':
        return XCircle
      case 'warning':
        return AlertCircle
      default:
        return Clock
    }
  }

  const getStatusColor = (status: AnalysisCheck['status']) => {
    switch (status) {
      case 'passed':
        return 'text-safe'
      case 'failed':
        return 'text-malicious'
      case 'warning':
        return 'text-suspicious'
      default:
        return 'text-neutral-400'
    }
  }

  return (
    <div className="glass-card">
      <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-6">Security Checks</h3>
      <div className="space-y-4">
        {checks.map((check) => {
          const Icon = getStatusIcon(check.status)
          const color = getStatusColor(check.status)

          return (
            <div key={check.id} className="flex items-start gap-4 p-3 rounded-lg transition-colors hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 group">
              <div className={clsx('p-2 rounded-lg bg-white dark:bg-neutral-900 shadow-sm border border-neutral-100 dark:border-neutral-800', {
                'ring-1 ring-safe/30': check.status === 'passed',
                'ring-1 ring-suspicious/30': check.status === 'warning',
                'ring-1 ring-malicious/30': check.status === 'failed',
              })}>
                <Icon className={clsx('w-5 h-5 flex-shrink-0', color)} />
              </div>
              <div className="flex-1 min-w-0 pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{check.title}</span>
                  <span className={clsx('text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white dark:bg-neutral-900 shadow-sm border border-neutral-100 dark:border-neutral-800', color)}>
                    {check.status}
                  </span>
                </div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">{check.details}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

