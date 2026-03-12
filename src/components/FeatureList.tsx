import type { AnalysisFeature } from '../types'
import { TrendingUp } from 'lucide-react'

interface FeatureListProps {
  features: AnalysisFeature[]
  maxItems?: number
}

export default function FeatureList({ features, maxItems = 5 }: FeatureListProps) {
  // Sort by impact: high > medium > low
  const impactScore = { high: 3, medium: 2, low: 1 }
  const sortedFeatures = [...features]
    .sort((a, b) => impactScore[b.impact] - impactScore[a.impact])
    .slice(0, maxItems)

  const formatValue = (value: string | number | boolean): string => {
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No'
    }
    if (typeof value === 'number') {
      return value.toLocaleString()
    }
    return String(value)
  }

  const getImpactColor = (impact: 'low' | 'medium' | 'high') => {
    switch (impact) {
      case 'high': return 'bg-malicious'
      case 'medium': return 'bg-suspicious'
      case 'low': return 'bg-safe'
    }
  }

  return (
    <div className="glass-card">
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Key Features</h3>
      </div>
      <div className="space-y-4">
        {sortedFeatures.map((feature, index) => (
          <div key={index} className="space-y-2 p-3 rounded-lg bg-neutral-50/50 dark:bg-neutral-800/30 border border-neutral-100 dark:border-neutral-800/50 transition-colors hover:bg-white dark:hover:bg-neutral-800/80">
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-700 dark:text-neutral-300 font-medium">{feature.name}</span>
              <div className="flex items-center gap-3">
                <span className="text-neutral-900 dark:text-white font-mono text-xs bg-white dark:bg-neutral-900 px-2 py-1 rounded shadow-sm border border-neutral-200 dark:border-neutral-700">{formatValue(feature.value)}</span>
                <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider text-white shadow-sm ${getImpactColor(feature.impact)}`}>
                  {feature.impact}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

