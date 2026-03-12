import { useState, useCallback } from 'react'
import { Upload, FileText, AlertTriangle, CheckCircle, XCircle, Download } from 'lucide-react'
import type { AnalysisResult } from '../types'
import { api } from '../services/api'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'



interface BatchResponse {
    total: number
    results: AnalysisResult[]
    summary: { safe: number; suspicious: number; malicious: number }
}

export default function BulkAnalysisPage() {
    const navigate = useNavigate()
    const [urls, setUrls] = useState('')
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const [batchResult, setBatchResult] = useState<BatchResponse | null>(null)
    const [error, setError] = useState('')
    const [progress, setProgress] = useState(0)
    const [dragOver, setDragOver] = useState(false)

    const handleAnalyze = async () => {
        const urlList = urls.split('\n').map(u => u.trim()).filter(u => u.length > 0)
        if (urlList.length === 0) return
        setIsAnalyzing(true)
        setError('')
        setBatchResult(null)
        setProgress(10)

        try {
            // Use the centralized api service
            const data: any = await api.batchAnalyze(urlList)
            setBatchResult(data)
            setProgress(100)
        } catch (e: any) {
            if (e.message.includes('Pro feature') || e.message.includes('403')) {
                setError('Batch Analysis is a Pro feature. Please upgrade to continue.')
                setTimeout(() => navigate('/pricing'), 2000)
            } else {
                setError('Failed to run batch analysis. Make sure the backend is running.')
            }
        } finally {
            setIsAnalyzing(false)
        }
    }

    const handleCSVUpload = async (file: File) => {
        setIsAnalyzing(true)
        setError('')
        setBatchResult(null)
        setProgress(10)

        try {
            const data: any = await api.analyzeCSV(file)
            setBatchResult(data)
            setProgress(100)
        } catch (e: any) {
            if (e.message.includes('Pro feature') || e.message.includes('403')) {
                setError('CSV Batch Analysis is a Pro feature. Please upgrade to continue.')
                setTimeout(() => navigate('/pricing'), 2000)
            } else {
                setError('Failed to process CSV file.')
            }
        } finally {
            setIsAnalyzing(false)
        }
    }

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setDragOver(false)
        const file = e.dataTransfer.files[0]
        if (file && (file.name.endsWith('.csv') || file.name.endsWith('.txt'))) {
            handleCSVUpload(file)
        }
    }, [])

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) handleCSVUpload(file)
    }

    const handleExportResults = () => {
        if (!batchResult) return
        const headers = ['URL', 'Label', 'Score', 'Explanation', 'Timestamp']
        const rows = batchResult.results.map(r => [r.url, r.label, r.score.toString(), r.explanation, r.timestamp])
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
        a.download = `bulk-analysis-${new Date().toISOString().split('T')[0]}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }

    const getLabelIcon = (label: string) => {
        if (label === 'safe') return <CheckCircle className="w-4 h-4 text-safe" />
        if (label === 'suspicious') return <AlertTriangle className="w-4 h-4 text-suspicious" />
        return <XCircle className="w-4 h-4 text-malicious" />
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-2 flex items-center gap-3">
                    <FileText className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                    Bulk Analysis
                </h1>
                <p className="text-neutral-600 dark:text-neutral-400">
                    Analyze multiple URLs at once. Paste a list or upload a CSV file.
                </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
                {/* Text Input */}
                <div className="glass-card">
                    <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-3">Paste URLs</h3>
                    <textarea
                        value={urls}
                        onChange={(e) => setUrls(e.target.value)}
                        placeholder={"https://example.com\nhttps://suspicious-site.tk\nhttps://another-url.com"}
                        className="w-full h-40 p-4 bg-transparent border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:ring-2 focus:ring-blue-500 outline-none resize-y font-mono text-sm"
                        disabled={isAnalyzing}
                    />
                    <div className="flex justify-between items-center mt-3">
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            {urls.split('\n').filter(u => u.trim()).length} URLs
                        </p>
                        <button
                            onClick={handleAnalyze}
                            disabled={isAnalyzing || !urls.trim()}
                            className="btn btn-primary disabled:opacity-50"
                        >
                            {isAnalyzing ? 'Analyzing...' : 'Analyze All'}
                        </button>
                    </div>
                </div>

                {/* CSV Upload */}
                <div
                    className={clsx('glass-card flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300', {
                        'ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-900/20': dragOver,
                    })}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('csv-file-input')?.click()}
                >
                    <Upload className="w-12 h-12 text-blue-500 dark:text-blue-400 mb-4" />
                    <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-2">Upload CSV</h3>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
                        Drag & drop a CSV file here, or click to browse
                    </p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">
                        Supports .csv and .txt files with one URL per line
                    </p>
                    <input
                        id="csv-file-input"
                        type="file"
                        accept=".csv,.txt"
                        className="hidden"
                        onChange={handleFileInput}
                    />
                </div>
            </div>

            {error && (
                <div className="glass-card bg-malicious-light/50 dark:bg-malicious-dark/20 text-malicious-dark dark:text-red-400 p-4 mb-6">
                    <p>{error}</p>
                </div>
            )}

            {isAnalyzing && (
                <div className="glass-card mb-6">
                    <div className="flex justify-between text-sm text-neutral-600 dark:text-neutral-400 mb-2">
                        <span>Analyzing URLs...</span>
                        <span>{progress}%</span>
                    </div>
                    <div className="h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-blue-600 rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            {batchResult && (
                <div className="space-y-6">
                    {/* Summary */}
                    <div className="glass-card">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Results Summary</h3>
                            <button onClick={handleExportResults} className="btn btn-secondary flex items-center gap-2">
                                <Download className="w-4 h-4" />
                                Export CSV
                            </button>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="text-center p-4 bg-safe/10 rounded-xl">
                                <p className="text-3xl font-bold text-safe">{batchResult.summary.safe}</p>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">Safe</p>
                            </div>
                            <div className="text-center p-4 bg-suspicious/10 rounded-xl">
                                <p className="text-3xl font-bold text-suspicious">{batchResult.summary.suspicious}</p>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">Suspicious</p>
                            </div>
                            <div className="text-center p-4 bg-malicious/10 rounded-xl">
                                <p className="text-3xl font-bold text-malicious">{batchResult.summary.malicious}</p>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">Malicious</p>
                            </div>
                        </div>
                    </div>

                    {/* Results Table */}
                    <div className="glass-card overflow-hidden">
                        <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4 px-2">Detailed Results</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-800/30">
                                        <th className="text-left py-3 px-4 text-sm font-bold text-neutral-700 dark:text-neutral-300">URL</th>
                                        <th className="text-center py-3 px-4 text-sm font-bold text-neutral-700 dark:text-neutral-300">Label</th>
                                        <th className="text-center py-3 px-4 text-sm font-bold text-neutral-700 dark:text-neutral-300">Score</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/50">
                                    {batchResult.results.map((result) => (
                                        <tr key={result.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                                            <td className="py-3 px-4 text-sm font-mono text-neutral-900 dark:text-white truncate max-w-xs">
                                                {result.url}
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <span className="inline-flex items-center gap-1.5">
                                                    {getLabelIcon(result.label)}
                                                    <span className={clsx('text-xs font-bold uppercase', {
                                                        'text-safe': result.label === 'safe',
                                                        'text-suspicious': result.label === 'suspicious',
                                                        'text-malicious': result.label === 'malicious',
                                                    })}>
                                                        {result.label}
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-center text-sm font-bold text-neutral-900 dark:text-white">
                                                {result.score.toFixed(1)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
