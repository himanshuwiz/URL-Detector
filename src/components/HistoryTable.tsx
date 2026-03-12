import type { AnalysisResult } from '../types'
import { format } from 'date-fns'
import { ExternalLink, Download } from 'lucide-react'
import { getRiskColor } from '../utils/riskHelpers'
import clsx from 'clsx'

interface HistoryTableProps {
  results: AnalysisResult[]
  onExport?: () => void
}

export default function HistoryTable({ results, onExport }: HistoryTableProps) {
  if (results.length === 0) {
    return (
      <div className="glass-card text-center py-12">
        <p className="text-neutral-500 dark:text-neutral-400">No analysis history found.</p>
      </div>
    )
  }

  return (
    <div className="glass-card overflow-hidden">
      <div className="flex items-center justify-between mb-4 px-4 pt-4">
        <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Analysis History</h3>
        {onExport && (
          <button onClick={onExport} className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full" aria-label="Analysis history table">
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/30">
              <th className="text-left py-3 px-6 text-sm font-bold text-neutral-700 dark:text-neutral-300">Timestamp</th>
              <th className="text-left py-3 px-6 text-sm font-bold text-neutral-700 dark:text-neutral-300">URL</th>
              <th className="text-center py-3 px-6 text-sm font-bold text-neutral-700 dark:text-neutral-300">Label</th>
              <th className="text-center py-3 px-6 text-sm font-bold text-neutral-700 dark:text-neutral-300">Score</th>
              <th className="text-right py-3 px-6 text-sm font-bold text-neutral-700 dark:text-neutral-300">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/50">
            {results.map((result) => {
              const color = getRiskColor(result.label)
              return (
                <tr key={result.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                  <td className="py-4 px-6 text-sm text-neutral-600 dark:text-neutral-400 font-medium">
                    {format(new Date(result.timestamp), 'MMM d, yyyy HH:mm')}
                  </td>
                  <td className="py-4 px-6 text-sm">
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 truncate block max-w-xs font-mono"
                    >
                      {result.url}
                    </a>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span
                      className={clsx('inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm', {
                        'bg-safe/10 text-safe': color === 'safe',
                        'bg-suspicious/10 text-suspicious': color === 'suspicious',
                        'bg-malicious/10 text-malicious text-red-400': color === 'malicious',
                      })}
                    >
                      {result.label}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center text-sm font-bold text-neutral-900 dark:text-white">
                    {result.score.toFixed(1)}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <a
                      href={`/analyze?url=${encodeURIComponent(result.url)}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                    >
                      View
                      <ExternalLink className="w-4 h-4 ml-1" />
                    </a>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

