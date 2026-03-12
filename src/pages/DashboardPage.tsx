import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area, Legend
} from 'recharts'
import { TrendingUp, AlertTriangle, Shield, Activity } from 'lucide-react'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { user } = useAuth()
  const { data: historyData } = useQuery({
    queryKey: ['history', user?.id, { limit: 1000 }],
    queryFn: () => api.getHistory({ limit: 1000 }),
  })

  // Process data for charts
  const labelCounts = historyData?.results.reduce(
    (acc, result) => {
      acc[result.label] = (acc[result.label] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  ) || { safe: 0, suspicious: 0, malicious: 0 }

  const pieData = [
    { name: 'Safe', value: labelCounts.safe || 0, color: '#10b981' },
    { name: 'Suspicious', value: labelCounts.suspicious || 0, color: '#f59e0b' },
    { name: 'Malicious', value: labelCounts.malicious || 0, color: '#ef4444' },
  ]

  const scoreDistribution = historyData?.results.reduce(
    (acc, result) => {
      const bucket = Math.floor(result.score / 10) * 10
      acc[bucket] = (acc[bucket] || 0) + 1
      return acc
    },
    {} as Record<number, number>
  ) || {}

  const barData = Object.entries(scoreDistribution)
    .map(([score, count]) => ({ score: `${score}-${Number(score) + 9}`, count }))
    .sort((a, b) => Number(a.score.split('-')[0]) - Number(b.score.split('-')[0]))

  // Generate daily trend data (last 30 days)
  const last30Days = eachDayOfInterval({
    start: subDays(new Date(), 29),
    end: new Date(),
  })

  const dailyTrend = last30Days.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd')
    const dayResults = historyData?.results.filter((r) => {
      const resultDate = format(new Date(r.timestamp), 'yyyy-MM-dd')
      return resultDate === dayStr
    }) || []

    return {
      date: format(day, 'MMM dd'),
      safe: dayResults.filter((r) => r.label === 'safe').length,
      suspicious: dayResults.filter((r) => r.label === 'suspicious').length,
      malicious: dayResults.filter((r) => r.label === 'malicious').length,
      total: dayResults.length,
    }
  })

  // Hourly distribution (fake data for demonstration)
  const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${hour}:00`,
    analyses: Math.floor(Math.random() * 20) + 5,
    malicious: Math.floor(Math.random() * 5),
  }))

  // Feature importance data (aggregate from all results)
  const featureImportance = historyData?.results.reduce((acc, result) => {
    result.features.forEach((feature) => {
      if (!acc[feature.name]) {
        acc[feature.name] = 0
      }
      // Weight impact: high = 3, medium = 2, low = 1
      const impactScore = feature.impact === 'high' ? 3 : feature.impact === 'medium' ? 2 : 1
      acc[feature.name] += impactScore
    })
    return acc
  }, {} as Record<string, number>) || {}

  const featureData = Object.entries(featureImportance)
    .map(([name, value]) => ({
      name: name.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      value: Math.round((value / (historyData?.results.length || 1)) * 100) / 100,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)

  const total = historyData?.results.length || 0
  const suspiciousPercent = total > 0 ? ((labelCounts.suspicious || 0) / total) * 100 : 0
  const maliciousPercent = total > 0 ? ((labelCounts.malicious || 0) / total) * 100 : 0
  const avgScore = total > 0
    ? historyData!.results.reduce((sum, r) => sum + r.score, 0) / total
    : 0

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-8">Dashboard & Insights</h1>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="glass-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-1">Total Analyses</p>
              <p className="text-3xl font-bold text-neutral-900 dark:text-white">{total}</p>
            </div>
            <Shield className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
        <div className="glass-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-1">Suspicious Rate</p>
              <p className="text-3xl font-bold text-suspicious dark:text-suspicious-light">{suspiciousPercent.toFixed(1)}%</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-suspicious dark:text-suspicious-light" />
          </div>
        </div>
        <div className="glass-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-1">Malicious Rate</p>
              <p className="text-3xl font-bold text-malicious dark:text-malicious-light">{maliciousPercent.toFixed(1)}%</p>
            </div>
            <TrendingUp className="w-8 h-8 text-malicious dark:text-malicious-light" />
          </div>
        </div>
        <div className="glass-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-1">Avg Risk Score</p>
              <p className="text-3xl font-bold text-neutral-900 dark:text-white">{avgScore.toFixed(1)}</p>
            </div>
            <Activity className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="glass-card">
          <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(11, 15, 25, 0.9)', borderColor: '#2D3748', borderRadius: '8px', color: '#f3f4f6' }}
                itemStyle={{ color: '#f3f4f6' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card">
          <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Score Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" opacity={0.5} />
              <XAxis dataKey="score" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(11, 15, 25, 0.9)', borderColor: '#2D3748', borderRadius: '8px', color: '#f3f4f6' }}
                itemStyle={{ color: '#f3f4f6' }}
              />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 - Daily Trends */}
      <div className="glass-card mb-8">
        <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Daily Analysis Trends (Last 30 Days)</h3>
        <ResponsiveContainer width="100%" height={350}>
          <AreaChart data={dailyTrend}>
            <defs>
              <linearGradient id="colorSafe" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorSuspicious" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorMalicious" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" opacity={0.5} />
            <XAxis dataKey="date" angle={-45} textAnchor="end" height={80} stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: 'rgba(11, 15, 25, 0.9)', borderColor: '#2D3748', borderRadius: '8px', color: '#f3f4f6' }}
              itemStyle={{ color: '#f3f4f6' }}
            />
            <Legend wrapperStyle={{ color: '#9ca3af' }} />
            <Area type="monotone" dataKey="safe" stackId="1" stroke="#10b981" fill="url(#colorSafe)" name="Safe" />
            <Area type="monotone" dataKey="suspicious" stackId="1" stroke="#f59e0b" fill="url(#colorSuspicious)" name="Suspicious" />
            <Area type="monotone" dataKey="malicious" stackId="1" stroke="#ef4444" fill="url(#colorMalicious)" name="Malicious" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Charts Row 3 */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="glass-card">
          <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Hourly Analysis Activity</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={hourlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" opacity={0.5} />
              <XAxis dataKey="hour" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(11, 15, 25, 0.9)', borderColor: '#2D3748', borderRadius: '8px', color: '#f3f4f6' }}
                itemStyle={{ color: '#f3f4f6' }}
              />
              <Legend wrapperStyle={{ color: '#9ca3af' }} />
              <Line type="monotone" dataKey="analyses" stroke="#3b82f6" strokeWidth={2} name="Total Analyses" dot={{ strokeWidth: 2 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="malicious" stroke="#ef4444" strokeWidth={2} name="Malicious" dot={{ strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card">
          <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Top Feature Importance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={featureData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" opacity={0.5} />
              <XAxis type="number" stroke="#9ca3af" />
              <YAxis dataKey="name" type="category" width={120} stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(11, 15, 25, 0.9)', borderColor: '#2D3748', borderRadius: '8px', color: '#f3f4f6' }}
                itemStyle={{ color: '#f3f4f6' }}
              />
              <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Analysis Graph */}
      <div className="glass-card mb-8">
        <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Recent Analyzed URLs - Risk Score Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={historyData?.results.slice(0, 15).reverse() || []}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" opacity={0.5} />
            <XAxis
              dataKey="url"
              stroke="#9ca3af"
              tickFormatter={(url) => {
                try { return new URL(url).hostname } catch { return url }
              }}
            />
            <YAxis stroke="#9ca3af" domain={[0, 100]} />
            <Tooltip
              contentStyle={{ backgroundColor: 'rgba(11, 15, 25, 0.9)', borderColor: '#2D3748', borderRadius: '8px', color: '#f3f4f6' }}
              itemStyle={{ color: '#f3f4f6' }}
            />
            <Line
              type="stepAfter"
              dataKey="score"
              stroke="#8b5cf6"
              strokeWidth={2}
              dot={{ r: 4, fill: '#8b5cf6' }}
              activeDot={{ r: 6 }}
              name="Risk Score"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {total === 0 && (
        <div className="glass-card text-center py-12">
          <p className="text-neutral-500 dark:text-neutral-400">No analysis data available yet. Start analyzing URLs to see insights.</p>
        </div>
      )}
    </div>
  )
}

