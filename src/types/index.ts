export type RiskLabel = 'safe' | 'suspicious' | 'malicious'

export interface AnalysisFeature {
  name: string
  value: string | number | boolean
  impact: 'low' | 'medium' | 'high'
}

export interface AnalysisCheck {
  id: string
  title: string
  status: 'passed' | 'warning' | 'failed'
  details: string
}

export interface AnalysisResult {
  id: string
  url: string
  label: RiskLabel
  score: number // 0-100
  explanation: string
  features: AnalysisFeature[]
  checks: AnalysisCheck[]
  timestamp: string
  intel?: DomainIntel
}

export interface DomainIntel {
  domain: string
  whois: {
    available: boolean
    registrar?: string
    creation_date?: string
    expiration_date?: string
    domain_age_days?: number
    name_servers?: string[]
    org?: string
    country?: string
    is_private?: boolean
    reason?: string
  }
  ssl: {
    available: boolean
    subject_cn?: string
    issuer_org?: string
    issuer_cn?: string
    not_before?: string
    not_after?: string
    san_domains?: string[]
    is_self_signed?: boolean
    version?: string
    reason?: string
  }
  dns: {
    available: boolean
    a_records: string[]
    mx_records: string[]
    ns_records: string[]
    txt_records: string[]
    reason?: string
  }
  ip_geo: {
    available: boolean
    ip?: string
    country?: string
    city?: string
    isp?: string
    org?: string
    asn?: string
    reason?: string
  }
  risk_flags: { flag: string; severity: 'low' | 'medium' | 'high' }[]
}

export interface HistoryFilters {
  label?: RiskLabel
  scoreMin?: number
  scoreMax?: number
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export interface HistoryResponse {
  results: AnalysisResult[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface BatchAnalysisJob {
  id: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  total: number
  completed: number
  failed: number
  results?: AnalysisResult[]
}

export interface ReportRequest {
  analysis_id: string
  user_label: RiskLabel
  notes?: string
}
export interface User {
  id: string
  email: string
  username?: string
  tier: 'free' | 'pro'
}

export interface AuthResponse {
  access_token: string
  token_type: string
}
