import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import HistoryTable from '../components/HistoryTable'
import { api } from '../services/api'
import type { HistoryFilters } from '../types'
import { Filter } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function HistoryPage() {
  const { user } = useAuth()
  const [filters, setFilters] = useState<HistoryFilters>({
    page: 1,
    limit: 50,
  })
  const [showFilters, setShowFilters] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['history', user?.id, filters],
    queryFn: () => api.getHistory(filters),
  })

  const handleFilterChange = (key: keyof HistoryFilters, value: string | number | undefined) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1, // Reset to first page when filters change
    }))
  }

  const handleExport = () => {
    if (data?.results) {
      const headers = ['URL', 'Label', 'Score', 'Explanation', 'Timestamp']
      const rows = data.results.map((r) => [
        r.url,
        r.label,
        r.score.toString(),
        r.explanation,
        r.timestamp,
      ])
      const csv = [headers, ...rows]
        .map((row) => row.map((cell) => {
          const strCell = cell ? String(cell) : ''
          return `"${strCell.replace(/"/g, '""')}"`
        }).join(','))
        .join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `history-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Analysis History</h1>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="btn btn-secondary flex items-center gap-2"
        >
          <Filter className="w-4 h-4" />
          Filters
        </button>
      </div>

      {showFilters && (
        <div className="glass-card mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Label</label>
              <select
                value={filters.label || ''}
                onChange={(e) => handleFilterChange('label', e.target.value || undefined)}
                className="input dark:bg-[#0B0F19] dark:text-white dark:border-neutral-800"
              >
                <option value="">All</option>
                <option value="safe">Safe</option>
                <option value="suspicious">Suspicious</option>
                <option value="malicious">Malicious</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Min Score</label>
              <input
                type="number"
                min="0"
                max="100"
                value={filters.scoreMin || ''}
                onChange={(e) =>
                  handleFilterChange('scoreMin', e.target.value ? Number(e.target.value) : undefined)
                }
                className="input dark:bg-[#0B0F19] dark:text-white dark:border-neutral-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Max Score</label>
              <input
                type="number"
                min="0"
                max="100"
                value={filters.scoreMax || ''}
                onChange={(e) =>
                  handleFilterChange('scoreMax', e.target.value ? Number(e.target.value) : undefined)
                }
                className="input dark:bg-[#0B0F19] dark:text-white dark:border-neutral-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Date From</label>
              <input
                type="date"
                value={filters.startDate || ''}
                onChange={(e) => handleFilterChange('startDate', e.target.value || undefined)}
                className="input dark:bg-[#0B0F19] dark:text-white dark:border-neutral-800 [color-scheme:light] dark:[color-scheme:dark]"
              />
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="glass-card text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400 mb-4"></div>
          <p className="text-neutral-600 dark:text-neutral-400">Loading history...</p>
        </div>
      )}

      {error && (
        <div className="glass-card bg-malicious-light/50 dark:bg-malicious-dark/20 border-malicious text-malicious-dark dark:text-red-400 p-4">
          <p>Failed to load history: {(error as Error).message}</p>
        </div>
      )}

      {data && (
        <div className="glass-card overflow-hidden">
          <HistoryTable results={data.results} onExport={handleExport} />
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 p-4 border-t border-[color:var(--border-color)]">
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Showing {data.results.length} of {data.total} results
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}
                  disabled={data.page === 1}
                  className="btn btn-secondary disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}
                  disabled={data.page >= data.totalPages}
                  className="btn btn-secondary disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

