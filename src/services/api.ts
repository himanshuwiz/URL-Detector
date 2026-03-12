import type { AnalysisResult, HistoryResponse, HistoryFilters, BatchAnalysisJob, ReportRequest, DomainIntel, User, AuthResponse } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': localStorage.getItem('token') ? `Bearer ${localStorage.getItem('token')}` : '',
      ...options?.headers,
    },
  })

  // Basic check for OK response before parsing
  if (!response.ok) {
    let errorMsg = `HTTP error! status: ${response.status}`
    try {
      const errorData = await response.json()
      errorMsg = errorData.error || errorData.detail || errorMsg
    } catch (e) {
      // Ignore parse error
    }
    throw new Error(errorMsg)
  }

  return response.json()
}



export const api = {
  analyzeUrl: async (url: string): Promise<AnalysisResult> => {
    return await fetchAPI<AnalysisResult>('/analyze', {
      method: 'POST',
      body: JSON.stringify({ url }),
    })
  },

  batchAnalyze: async (urls: string[]): Promise<any> => {
    return fetchAPI<any>('/analyze-batch', {
      method: 'POST',
      body: JSON.stringify({ urls }),
    })
  },

  getJobStatus: async (jobId: string): Promise<BatchAnalysisJob> => {
    return fetchAPI<BatchAnalysisJob>(`/jobs/${jobId}`)
  },

  getHistory: async (filters?: HistoryFilters): Promise<HistoryResponse> => {
    const params = new URLSearchParams()
    if (filters?.label) params.append('label', filters.label)
    if (filters?.scoreMin !== undefined) params.append('score_min', filters.scoreMin.toString())
    if (filters?.scoreMax !== undefined) params.append('score_max', filters.scoreMax.toString())
    if (filters?.startDate) params.append('start_date', filters.startDate)
    if (filters?.endDate) params.append('end_date', filters.endDate)
    if (filters?.page) params.append('page', filters.page.toString())
    if (filters?.limit) params.append('limit', filters.limit.toString())

    return fetchAPI<HistoryResponse>(`/history?${params.toString()}`)
  },

  reportAnalysis: async (report: ReportRequest): Promise<{ success: boolean }> => {
    return fetchAPI<{ success: boolean }>('/report', {
      method: 'POST',
      body: JSON.stringify(report),
    })
  },

  getDomainIntel: async (url: string): Promise<DomainIntel> => {
    return fetchAPI<DomainIntel>(`/domain-intel?url=${encodeURIComponent(url)}`)
  },

  analyzeEmail: async (body: string): Promise<any> => {
    return fetchAPI<any>('/analyze-email', {
      method: 'POST',
      body: JSON.stringify({ body }),
    })
  },

  analyzeCSV: async (file: File): Promise<any> => {
    const formData = new FormData()
    formData.append('file', file)
    return fetch(`${API_BASE_URL}/analyze-csv`, {
      method: 'POST',
      headers: {
        'Authorization': localStorage.getItem('token') ? `Bearer ${localStorage.getItem('token')}` : '',
      },
      body: formData,
    }).then(async res => {
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.detail || 'CSV analysis failed')
      }
      return res.json()
    })
  },

  // Auth Methods
  register: async (email: string, username: string, password: string): Promise<User> => {
    return fetchAPI<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, username, password }),
    })
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    // FastAPI OAuth2PasswordRequestForm expects form data
    const formData = new URLSearchParams()
    formData.append('username', email)
    formData.append('password', password)

    return fetchAPI<AuthResponse>('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    })
  },

  getMe: async (): Promise<User> => {
    return fetchAPI<User>('/auth/me')
  },

  upgradeUser: async (): Promise<{ success: boolean; tier: 'pro' | 'free' }> => {
    return fetchAPI<{ success: boolean; tier: 'pro' | 'free' }>('/auth/upgrade', {
      method: 'POST'
    })
  },
}

