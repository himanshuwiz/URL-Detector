import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import URLInput from '../components/URLInput'
import RiskCard from '../components/RiskCard'
import FeatureList from '../components/FeatureList'
import CheckTimeline from '../components/CheckTimeline'
import Modal from '../components/Modal'
import Toast, { type ToastType } from '../components/Toast'
import DomainIntelCard from '../components/DomainIntelCard'
import URLGraph from '../components/URLGraph'
import LimitModal from '../components/LimitModal'
import { api } from '../services/api'
import type { AnalysisResult, DomainIntel } from '../types'
import { Copy, Share2, Download, Flag, Network, Crown, UserPlus } from 'lucide-react'
import { format } from 'date-fns'
import { useAuth } from '../context/AuthContext'

export default function AnalyzePage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [intel, setIntel] = useState<DomainIntel | null>(null)
  const [loadingIntel, setLoadingIntel] = useState(false)
  const [showJsonModal, setShowJsonModal] = useState(false)
  const [showGraph, setShowGraph] = useState(false)
  const [limitModal, setLimitModal] = useState<{ isOpen: boolean; type: 'guest' | 'free' }>({
    isOpen: false,
    type: 'guest'
  })
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  const initialUrl = searchParams.get('url') || ''

  const analyzeMutation = useMutation({
    mutationFn: api.analyzeUrl,
    onSuccess: (data) => {
      setResult(data)
      navigate(`/analyze?url=${encodeURIComponent(data.url)}`, { replace: true })
    },
    onError: (error: Error) => {
      if (error.message.includes('Limit reached') || error.message.includes('403')) {
        setLimitModal({
          isOpen: true,
          type: user ? 'free' : 'guest'
        })
      } else {
        setToast({ message: error.message || 'Failed to analyze URL', type: 'error' })
      }
    },
  })

  useEffect(() => {
    if (initialUrl) {
      analyzeMutation.mutate(initialUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAnalyze = (url: string) => {
    setResult(null)
    setIntel(null)
    setShowGraph(false)
    analyzeMutation.mutate(url)
  }

  const fetchIntel = async () => {
    if (!result || intel) return
    setLoadingIntel(true)
    try {
      const data = await api.getDomainIntel(result.url)
      setIntel(data)
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to fetch domain intelligence', type: 'error' })
    } finally {
      setLoadingIntel(false)
    }
  }

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(JSON.stringify(result, null, 2))
      setToast({ message: 'Results copied to clipboard', type: 'success' })
    }
  }

  const handleShare = () => {
    if (result) {
      const shareUrl = `${window.location.origin}/analyze?url=${encodeURIComponent(result.url)}`
      navigator.clipboard.writeText(shareUrl)
      setToast({ message: 'Share link copied to clipboard', type: 'success' })
    }
  }

  const handleExport = () => {
    if (result) {
      const headers = ['URL', 'Label', 'Score', 'Explanation', 'Timestamp']
      const rows = [[result.url, result.label, result.score, result.explanation, result.timestamp]]
      const csv = [headers, ...rows]
        .map(row => row.map(cell => {
          const strCell = cell ? String(cell) : ''
          return `"${strCell.replace(/"/g, '""')}"`
        }).join(','))
        .join('\n')

      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `analysis-${format(new Date(), 'yyyy-MM-dd')}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      setToast({ message: 'Results exported to CSV', type: 'success' })
    }
  }

  const handleReport = async () => {
    if (result) {
      try {
        await api.reportAnalysis({
          analysis_id: result.id,
          user_label: result.label,
          notes: 'User reported false positive',
        })
        setToast({ message: 'Report submitted successfully', type: 'success' })
      } catch (error) {
        setToast({ message: 'Failed to submit report', type: 'error' })
      }
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-4">Analyze URL</h1>
        <URLInput onSubmit={handleAnalyze} isLoading={analyzeMutation.isPending} />
      </div>

      {analyzeMutation.isPending && (
        <div className="glass-card text-center py-12">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent dark:border-blue-400 dark:border-t-transparent mb-4"></div>
          <p className="text-neutral-600 dark:text-neutral-400 font-medium">Scanning URL — running security checks...</p>
        </div>
      )}

      {result && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <RiskCard result={result} />

          <div className="flex flex-wrap gap-3 p-4 glass-card bg-neutral-50/50 dark:bg-neutral-900/30">
            <button onClick={handleCopy} className="btn btn-secondary flex items-center gap-2 text-sm">
              <Copy className="w-4 h-4" />
              Copy JSON
            </button>
            <button onClick={handleShare} className="btn btn-secondary flex items-center gap-2 text-sm">
              <Share2 className="w-4 h-4" />
              Share
            </button>
            <button onClick={handleExport} className="btn btn-secondary flex items-center gap-2 text-sm">
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button onClick={handleReport} className="btn btn-secondary flex items-center gap-2 text-sm">
              <Flag className="w-4 h-4" />
              Report Issue
            </button>
            <button
              onClick={() => setShowJsonModal(true)}
              className="btn btn-secondary flex items-center gap-2 text-sm ml-auto"
            >
              View Raw JSON
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <FeatureList features={result.features} />
            <CheckTimeline checks={result.checks} />
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <Network className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Infrastructure & Relationships
              </h2>
              {intel && user?.tier === 'pro' ? (
                <button
                  onClick={() => setShowGraph(!showGraph)}
                  className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {showGraph ? 'Hide Relationship Graph' : 'Show Relationship Graph'}
                </button>
              ) : intel ? (
                <button
                  onClick={() => setLimitModal({ isOpen: true, type: user ? 'free' : 'guest' })}
                  className="flex items-center gap-1.5 px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-lg text-xs font-bold hover:bg-amber-200 transition-colors"
                >
                  {user ? <Crown className="w-3 h-3 fill-current" /> : <UserPlus className="w-3 h-3" />}
                  {user ? 'Unlock Relationship Graph' : 'Sign Up to Unlock Graph'}
                </button>
              ) : null}
            </div>

            {showGraph && intel && (
              <div className="h-[500px] w-full animate-in zoom-in duration-500">
                <URLGraph intel={intel} />
              </div>
            )}

            <DomainIntelCard
              url={result.url}
              intel={intel}
              isLoading={loadingIntel}
              onFetch={fetchIntel}
            />
          </div>
        </div>
      )}

      <Modal
        isOpen={showJsonModal}
        onClose={() => setShowJsonModal(false)}
        title="Raw Analysis Results"
        size="lg"
      >
        <pre className="bg-neutral-900 dark:bg-[#0B0F19] text-neutral-100 p-6 rounded-xl overflow-auto text-xs font-mono shadow-inner border border-neutral-800 dark:border-neutral-800">
          {JSON.stringify(result, null, 2)}
        </pre>
      </Modal>

      <LimitModal
        isOpen={limitModal.isOpen}
        onClose={() => setLimitModal(prev => ({ ...prev, isOpen: false }))}
        type={limitModal.type}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

