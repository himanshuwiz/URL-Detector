import type { AnalysisResult } from '../types'
import { getRiskColor, getRiskMessage, getRecommendedAction } from '../utils/riskHelpers'
import { Shield, AlertTriangle, XCircle, CheckCircle } from 'lucide-react'
import clsx from 'clsx'

interface RiskCardProps {
  result: AnalysisResult
}

export default function RiskCard({ result }: RiskCardProps) {
  const color = getRiskColor(result.label)
  const message = getRiskMessage(result.label)
  const action = getRecommendedAction(result.label)

  const iconMap = {
    safe: CheckCircle,
    suspicious: AlertTriangle,
    malicious: XCircle,
  }

  const Icon = iconMap[result.label] || Shield

  return (
    <div className={clsx('glass-card relative overflow-hidden transition-all duration-500 hover:-translate-y-1', {
      'ring-1 ring-safe/30 shadow-safe/10': color === 'safe',
      'ring-1 ring-suspicious/30 shadow-suspicious/10': color === 'suspicious',
      'ring-1 ring-malicious/30 shadow-malicious/10': color === 'malicious',
    })}>
      {/* Dynamic Gradient Background Accent */}
      <div className={clsx('absolute top-0 left-0 w-full h-1', {
        'bg-gradient-to-r from-safe-light to-safe': color === 'safe',
        'bg-gradient-to-r from-suspicious-light to-suspicious': color === 'suspicious',
        'bg-gradient-to-r from-malicious-light to-malicious': color === 'malicious',
      })} />

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={clsx('p-3 rounded-xl shadow-lg', {
            'gradient-safe': color === 'safe',
            'gradient-suspicious': color === 'suspicious',
            'gradient-malicious': color === 'malicious',
          })}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white capitalize">{result.label}</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{message}</p>
          </div>
        </div>
        <div className="text-right">
          <div className={clsx('text-4xl font-bold tracking-tight', {
            'text-safe dark:text-safe-light': color === 'safe',
            'text-suspicious dark:text-suspicious-light': color === 'suspicious',
            'text-malicious dark:text-malicious-light': color === 'malicious',
          })}>
            {result.score.toFixed(1)}
          </div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium uppercase tracking-wider mt-1">Risk Score</div>
        </div>
      </div>

      <div className="mb-4">
        <div className="h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden shadow-inner">
          <div
            className={clsx('h-full transition-all duration-1000 ease-out relative', {
              'gradient-safe': color === 'safe',
              'gradient-suspicious': color === 'suspicious',
              'gradient-malicious': color === 'malicious',
            })}
            style={{ width: `${result.score}%` }}
            role="progressbar"
            aria-valuenow={result.score}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {/* Shimmer effect */}
            <div className="absolute top-0 left-0 w-full h-full bg-white/20 blur-[2px] -skew-x-12 translate-x-[-100%] animate-[shimmer_2s_infinite]" />
          </div>
        </div>
      </div>

      <div className="mb-4">
        <p className="text-sm text-neutral-700 dark:text-neutral-300">{result.explanation}</p>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-neutral-200 dark:border-neutral-700">
        <div>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">Recommended Action:</span>
          <span className={clsx('ml-2 font-medium capitalize', {
            'text-safe': color === 'safe',
            'text-suspicious': color === 'suspicious',
            'text-malicious': color === 'malicious',
          })}>
            {action}
          </span>
        </div>
      </div>
    </div>
  )
}

