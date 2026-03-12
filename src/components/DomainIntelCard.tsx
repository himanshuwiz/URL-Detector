import { useState } from 'react'
import { Globe, Lock, Server, MapPin, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import clsx from 'clsx'
import { DomainIntel } from '../types'

interface DomainIntelCardProps {
    url: string
    intel?: DomainIntel | null
    isLoading?: boolean
    onFetch?: () => void
}

export default function DomainIntelCard({ intel, isLoading, onFetch }: DomainIntelCardProps) {
    const [activeTab, setActiveTab] = useState<'whois' | 'ssl' | 'dns' | 'ip'>('whois')
    const [expanded, setExpanded] = useState(false)

    const handleToggle = () => {
        if (!intel && onFetch) {
            onFetch()
            setExpanded(true)
        } else {
            setExpanded(!expanded)
        }
    }

    const tabs = [
        { key: 'whois' as const, label: 'WHOIS', icon: Globe },
        { key: 'ssl' as const, label: 'SSL', icon: Lock },
        { key: 'dns' as const, label: 'DNS', icon: Server },
        { key: 'ip' as const, label: 'IP Location', icon: MapPin },
    ]

    const InfoRow = ({ label, value, warn }: { label: string; value?: string | null; warn?: boolean }) => (
        <div className="flex justify-between py-2 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
            <span className="text-sm text-neutral-500 dark:text-neutral-400">{label}</span>
            <span className={clsx('text-sm font-medium text-right max-w-[60%] truncate', {
                'text-malicious': warn,
                'text-neutral-900 dark:text-white': !warn,
            })}>
                {value || 'N/A'}
            </span>
        </div>
    )

    return (
        <div className="glass-card">
            <button
                onClick={handleToggle}
                disabled={isLoading}
                className="w-full flex items-center justify-between"
            >
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl">
                        <Globe className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="text-left">
                        <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Domain Intelligence</h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">WHOIS, SSL, DNS, and IP geolocation</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-indigo-600 border-t-transparent" />}
                    {expanded ? <ChevronUp className="w-5 h-5 text-neutral-400" /> : <ChevronDown className="w-5 h-5 text-neutral-400" />}
                </div>
            </button>

            {
                expanded && intel && (
                    <div className="mt-4 space-y-4">
                        {/* Risk Flags */}
                        {intel.risk_flags.length > 0 && (
                            <div className="space-y-2">
                                {intel.risk_flags.map((flag, i) => (
                                    <div key={i} className={clsx('flex items-center gap-2 text-sm px-3 py-2 rounded-lg', {
                                        'bg-malicious/10 text-malicious': flag.severity === 'high',
                                        'bg-suspicious/10 text-suspicious': flag.severity === 'medium',
                                        'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400': flag.severity === 'low',
                                    })}>
                                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                                        {flag.flag}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Tabs */}
                        <div className="flex gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl">
                            {tabs.map((tab) => {
                                const Icon = tab.icon
                                return (
                                    <button
                                        key={tab.key}
                                        onClick={() => setActiveTab(tab.key)}
                                        className={clsx('flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-sm font-medium transition-all', {
                                            'bg-white dark:bg-[#1A1F2E] text-neutral-900 dark:text-white shadow-sm': activeTab === tab.key,
                                            'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300': activeTab !== tab.key,
                                        })}
                                    >
                                        <Icon className="w-4 h-4" />
                                        <span className="hidden sm:inline">{tab.label}</span>
                                    </button>
                                )
                            })}
                        </div>

                        {/* Tab Content */}
                        <div className="min-h-[120px]">
                            {activeTab === 'whois' && (
                                intel.whois.available ? (
                                    <div>
                                        <InfoRow label="Registrar" value={intel.whois.registrar} />
                                        <InfoRow label="Organization" value={intel.whois.org} />
                                        <InfoRow label="Country" value={intel.whois.country} />
                                        <InfoRow label="Created" value={intel.whois.creation_date?.split('T')[0]} />
                                        <InfoRow label="Expires" value={intel.whois.expiration_date?.split('T')[0]} />
                                        <InfoRow
                                            label="Domain Age"
                                            value={intel.whois.domain_age_days != null ? `${intel.whois.domain_age_days} days` : undefined}
                                            warn={intel.whois.domain_age_days != null && intel.whois.domain_age_days < 30}
                                        />
                                        <InfoRow label="Privacy Protected" value={intel.whois.is_private ? 'Yes' : 'No'} />
                                    </div>
                                ) : (
                                    <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4 text-center">WHOIS data unavailable: {intel.whois.reason}</p>
                                )
                            )}

                            {activeTab === 'ssl' && (
                                intel.ssl.available ? (
                                    <div>
                                        <InfoRow label="Subject" value={intel.ssl.subject_cn} />
                                        <InfoRow label="Issuer" value={intel.ssl.issuer_org} />
                                        <InfoRow label="Valid From" value={intel.ssl.not_before} />
                                        <InfoRow label="Valid Until" value={intel.ssl.not_after} />
                                        <InfoRow label="Self-Signed" value={intel.ssl.is_self_signed ? 'Yes ⚠️' : 'No'} warn={intel.ssl.is_self_signed} />
                                        {intel.ssl.san_domains && intel.ssl.san_domains.length > 0 && (
                                            <div className="mt-2">
                                                <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">SAN Domains:</p>
                                                <div className="flex flex-wrap gap-1">
                                                    {intel.ssl.san_domains.slice(0, 5).map((d, i) => (
                                                        <span key={i} className="text-xs bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-md text-neutral-700 dark:text-neutral-300">{d}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-sm text-malicious py-4 text-center">No SSL certificate found ⚠️</p>
                                )
                            )}

                            {activeTab === 'dns' && (
                                intel.dns.available ? (
                                    <div>
                                        <InfoRow label="A Records" value={intel.dns.a_records?.join(', ') || 'None'} />
                                        <InfoRow label="MX Records" value={intel.dns.mx_records?.join(', ') || 'None'} />
                                        <InfoRow label="NS Records" value={intel.dns.ns_records?.join(', ') || 'None'} />
                                        {intel.dns.txt_records && intel.dns.txt_records.length > 0 && (
                                            <div className="mt-2">
                                                <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">TXT Records:</p>
                                                {intel.dns.txt_records.map((t, i) => (
                                                    <p key={i} className="text-xs font-mono text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800/50 p-1.5 rounded mb-1 break-all">{t}</p>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4 text-center">DNS data unavailable</p>
                                )
                            )}

                            {activeTab === 'ip' && (
                                intel.ip_geo.available ? (
                                    <div>
                                        <InfoRow label="IP Address" value={intel.ip_geo.ip} />
                                        <InfoRow label="Country" value={intel.ip_geo.country} />
                                        <InfoRow label="City" value={intel.ip_geo.city} />
                                        <InfoRow label="ISP" value={intel.ip_geo.isp} />
                                        <InfoRow label="Organization" value={intel.ip_geo.org} />
                                        <InfoRow label="ASN" value={intel.ip_geo.asn} />
                                    </div>
                                ) : (
                                    <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4 text-center">IP geolocation unavailable</p>
                                )
                            )}
                        </div>
                    </div>
                )
            }
        </div >
    )
}
