import { useState } from 'react'
import { Mail, AlertTriangle, CheckCircle, XCircle, Search } from 'lucide-react'
import type { AnalysisResult } from '../types'
import { api } from '../services/api'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'



interface EmailScanResponse {
    urls_found: number
    results: AnalysisResult[]
    summary: string
    worst_url?: AnalysisResult
}

export default function EmailScannerPage() {
    const navigate = useNavigate()
    const [emailBody, setEmailBody] = useState('')
    const [isScanning, setIsScanning] = useState(false)
    const [scanResult, setScanResult] = useState<EmailScanResponse | null>(null)
    const [error, setError] = useState('')

    const handleScan = async () => {
        if (!emailBody.trim()) return
        setIsScanning(true)
        setError('')
        setScanResult(null)

        try {
            const data = await api.analyzeEmail(emailBody)
            setScanResult(data)
        } catch (e: any) {
            if (e.message.includes('Daily scan limit reached') || e.message.includes('403')) {
                setError('Daily scan limit reached! Upgrade to Pro for unlimited scans.')
                setTimeout(() => navigate('/pricing'), 2000)
            } else {
                setError('Failed to scan email. Make sure the backend is running.')
            }
        } finally {
            setIsScanning(false)
        }
    }

    const getLabelIcon = (label: string) => {
        if (label === 'safe') return <CheckCircle className="w-5 h-5 text-safe" />
        if (label === 'suspicious') return <AlertTriangle className="w-5 h-5 text-suspicious" />
        return <XCircle className="w-5 h-5 text-malicious" />
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-2 flex items-center gap-3">
                    <Mail className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                    Email Scanner
                </h1>
                <p className="text-neutral-600 dark:text-neutral-400">
                    Paste an email body below and we'll extract all URLs and analyze each one for phishing risks.
                </p>
            </div>

            <div className="glass-card mb-6">
                <textarea
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Paste the full email body here... We'll find and analyze all embedded URLs."
                    className="w-full h-48 p-4 bg-transparent border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-y font-mono text-sm"
                    disabled={isScanning}
                />
                <div className="flex justify-between items-center mt-4">
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {emailBody.length} characters
                    </p>
                    <button
                        onClick={handleScan}
                        disabled={isScanning || !emailBody.trim()}
                        className="btn btn-primary flex items-center gap-2 disabled:opacity-50"
                    >
                        <Search className="w-4 h-4" />
                        {isScanning ? 'Scanning...' : 'Scan Email'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="glass-card bg-malicious-light/50 dark:bg-malicious-dark/20 border-malicious text-malicious-dark dark:text-red-400 p-4 mb-6">
                    <p>{error}</p>
                </div>
            )}

            {isScanning && (
                <div className="glass-card text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent dark:border-blue-400 dark:border-t-transparent mb-4"></div>
                    <p className="text-neutral-600 dark:text-neutral-400 font-medium">Extracting and analyzing URLs from email...</p>
                </div>
            )}

            {scanResult && (
                <div className="space-y-6">
                    {/* Summary Card */}
                    <div className={clsx('glass-card border-l-4', {
                        'border-l-safe': scanResult.results.every(r => r.label === 'safe'),
                        'border-l-suspicious': scanResult.results.some(r => r.label === 'suspicious') && !scanResult.results.some(r => r.label === 'malicious'),
                        'border-l-malicious': scanResult.results.some(r => r.label === 'malicious'),
                    })}>
                        <div className="flex items-start gap-4">
                            <div className={clsx('p-3 rounded-xl', {
                                'bg-safe/10': scanResult.results.every(r => r.label === 'safe'),
                                'bg-suspicious/10': scanResult.results.some(r => r.label === 'suspicious'),
                                'bg-malicious/10': scanResult.results.some(r => r.label === 'malicious'),
                            })}>
                                <Mail className={clsx('w-6 h-6', {
                                    'text-safe': scanResult.results.every(r => r.label === 'safe'),
                                    'text-suspicious': scanResult.results.some(r => r.label === 'suspicious'),
                                    'text-malicious': scanResult.results.some(r => r.label === 'malicious'),
                                })} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Scan Complete</h3>
                                <p className="text-neutral-600 dark:text-neutral-400 mt-1">{scanResult.summary}</p>
                                <p className="text-sm text-neutral-500 dark:text-neutral-500 mt-2">
                                    {scanResult.urls_found} URL{scanResult.urls_found !== 1 ? 's' : ''} found and analyzed
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Results List */}
                    {scanResult.results.length > 0 && (
                        <div className="glass-card">
                            <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-4">Detected URLs</h3>
                            <div className="space-y-3">
                                {scanResult.results.map((result) => (
                                    <div
                                        key={result.id}
                                        className={clsx('p-4 rounded-xl border transition-all duration-200 hover:shadow-md', {
                                            'border-safe/20 bg-safe/5 dark:bg-safe/5': result.label === 'safe',
                                            'border-suspicious/20 bg-suspicious/5 dark:bg-suspicious/5': result.label === 'suspicious',
                                            'border-malicious/20 bg-malicious/5 dark:bg-malicious/5': result.label === 'malicious',
                                        })}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {getLabelIcon(result.label)}
                                                <div className="min-w-0">
                                                    <p className="text-sm font-mono text-neutral-900 dark:text-white truncate">{result.url}</p>
                                                    <p className="text-xs text-neutral-500 dark:text-neutral-400 capitalize">{result.label}</p>
                                                </div>
                                            </div>
                                            <div className={clsx('text-2xl font-bold', {
                                                'text-safe': result.label === 'safe',
                                                'text-suspicious': result.label === 'suspicious',
                                                'text-malicious': result.label === 'malicious',
                                            })}>
                                                {result.score.toFixed(1)}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
