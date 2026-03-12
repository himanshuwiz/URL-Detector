import type { AnalysisResult } from '../types'

// Helper function to generate random dates within the last 30 days
const randomDate = (daysAgo: number) => {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

// Helper function to generate random score based on label
const randomScore = (label: 'safe' | 'suspicious' | 'malicious') => {
  switch (label) {
    case 'safe':
      return Math.random() * 30 // 0-30
    case 'suspicious':
      return 30 + Math.random() * 40 // 30-70
    case 'malicious':
      return 70 + Math.random() * 30 // 70-100
    default:
      return Math.random() * 100
  }
}

// Generate fake URLs
const generateFakeUrl = (index: number, label: 'safe' | 'suspicious' | 'malicious') => {
  const domains = {
    safe: ['example.com', 'github.com', 'stackoverflow.com', 'microsoft.com', 'google.com', 'amazon.com', 'netflix.com', 'twitter.com'],
    suspicious: ['new-site-123.com', 'secure-bank-update.net', 'verify-account-now.org', 'urgent-action-required.com', 'suspicious-domain-xyz.net'],
    malicious: ['phishing-bank-scam.net', 'fake-paypal-login.com', 'malware-download.org', 'trojan-horse-site.com', 'steal-credentials.net']
  }

  const domainList = domains[label]
  const domain = domainList[index % domainList.length]
  const path = label === 'malicious' ? '/login/verify' : label === 'suspicious' ? '/update/account' : ''
  return `https://${domain}${path}`
}

// Generate fake features
const generateFeatures = (label: 'safe' | 'suspicious' | 'malicious') => {
  const baseFeatures = {
    safe: [
      { name: 'domain_age_days', value: '1000+', impact: 'low' as const },
      { name: 'has_valid_ssl', value: 'true', impact: 'low' as const },
      { name: 'is_in_blocklist', value: 'false', impact: 'low' as const },
      { name: 'url_length', value: '25', impact: 'low' as const },
      { name: 'reputation_score', value: '0.9', impact: 'low' as const },
    ],
    suspicious: [
      { name: 'domain_age_days', value: '15', impact: 'medium' as const },
      { name: 'has_mixed_content', value: 'true', impact: 'medium' as const },
      { name: 'url_length', value: '120', impact: 'medium' as const },
      { name: 'has_valid_ssl', value: 'false', impact: 'high' as const },
      { name: 'suspicious_keywords', value: '3', impact: 'medium' as const },
    ],
    malicious: [
      { name: 'domain_age_days', value: '2', impact: 'high' as const },
      { name: 'is_in_blocklist', value: 'true', impact: 'high' as const },
      { name: 'has_valid_ssl', value: 'false', impact: 'high' as const },
      { name: 'phishing_similarity', value: '0.95', impact: 'high' as const },
      { name: 'malware_indicators', value: '2', impact: 'high' as const },
    ],
  }
  return baseFeatures[label]
}

// Generate fake checks
const generateChecks = (label: 'safe' | 'suspicious' | 'malicious') => {
  const baseChecks = {
    safe: [
      { id: '1', title: 'SSL Certificate', status: 'passed' as const, details: 'Valid SSL certificate issued by trusted CA' },
      { id: '2', title: 'DNS Resolution', status: 'passed' as const, details: 'DNS records resolve correctly' },
      { id: '3', title: 'WHOIS Record', status: 'passed' as const, details: 'Domain registered for 5+ years' },
      { id: '4', title: 'Blocklist Check', status: 'passed' as const, details: 'Not found in known blocklists' },
    ],
    suspicious: [
      { id: '5', title: 'SSL Certificate', status: 'warning' as const, details: 'SSL certificate present but self-signed' },
      { id: '6', title: 'DNS Resolution', status: 'warning' as const, details: 'Fast-flux DNS pattern detected' },
      { id: '7', title: 'WHOIS Record', status: 'warning' as const, details: 'Domain registered recently' },
      { id: '8', title: 'Blocklist Check', status: 'passed' as const, details: 'Not in blocklists yet' },
    ],
    malicious: [
      { id: '9', title: 'SSL Certificate', status: 'failed' as const, details: 'No valid SSL certificate' },
      { id: '10', title: 'DNS Resolution', status: 'warning' as const, details: 'Suspicious DNS configuration' },
      { id: '11', title: 'WHOIS Record', status: 'failed' as const, details: 'Domain registered recently with privacy protection' },
      { id: '12', title: 'Blocklist Check', status: 'failed' as const, details: 'Found in known phishing blocklists' },
      { id: '13', title: 'Content Analysis', status: 'warning' as const, details: 'High similarity to known phishing pages' },
    ],
  }
  return baseChecks[label]
}

// Generate explanations
const generateExplanation = (label: 'safe' | 'suspicious' | 'malicious') => {
  const explanations = {
    safe: [
      'Legitimate domain with valid SSL certificate and established reputation.',
      'Well-known domain with long history and positive security indicators.',
      'Trusted website with proper security measures in place.',
      'Verified domain with no security concerns detected.',
    ],
    suspicious: [
      'Newly registered domain with suspicious patterns and mixed content warnings.',
      'Domain shows concerning characteristics but not definitively malicious.',
      'Multiple red flags detected including recent registration and unusual patterns.',
      'Suspicious indicators present, recommend caution when accessing.',
    ],
    malicious: [
      'High similarity to known phishing pages targeting banking services. Multiple red flags detected.',
      'Malicious domain confirmed in multiple security databases. Do not access.',
      'Phishing site detected with high confidence. Contains malware indicators.',
      'Confirmed malicious website. Strongly recommend avoiding this URL.',
    ],
  }
  const list = explanations[label]
  return list[Math.floor(Math.random() * list.length)]
}

// Generate 100 fake analysis results
export const mockAnalysisResults: AnalysisResult[] = Array.from({ length: 100 }, (_, i) => {
  // Distribute labels: 60% safe, 25% suspicious, 15% malicious
  let label: 'safe' | 'suspicious' | 'malicious'
  const rand = Math.random()
  if (rand < 0.6) {
    label = 'safe'
  } else if (rand < 0.85) {
    label = 'suspicious'
  } else {
    label = 'malicious'
  }

  const score = randomScore(label)
  const daysAgo = Math.floor(Math.random() * 30) // Last 30 days

  return {
    id: `mock-${i + 1}`,
    url: generateFakeUrl(i, label),
    label,
    score: Math.round(score * 10) / 10,
    explanation: generateExplanation(label),
    features: generateFeatures(label),
    checks: generateChecks(label),
    timestamp: randomDate(daysAgo),
  }
})

// Generate mock history response
export const mockHistoryResponse = {
  results: mockAnalysisResults,
  total: mockAnalysisResults.length,
  page: 1,
  limit: 100,
  totalPages: 1,
}

