import type { RiskLabel } from '../types'

export function getRiskColor(label: RiskLabel): string {
  switch (label) {
    case 'safe':
      return 'safe'
    case 'suspicious':
      return 'suspicious'
    case 'malicious':
      return 'malicious'
    default:
      return 'neutral'
  }
}

export function getRiskMessage(label: RiskLabel): string {
  switch (label) {
    case 'safe':
      return 'This URL appears safe to visit.'
    case 'suspicious':
      return 'This URL shows suspicious characteristics. Proceed with caution.'
    case 'malicious':
      return 'This URL is flagged as potentially malicious. Avoid visiting.'
    default:
      return 'Unable to determine risk level.'
  }
}

export function getRecommendedAction(label: RiskLabel): string {
  switch (label) {
    case 'safe':
      return 'Allow'
    case 'suspicious':
      return 'Caution'
    case 'malicious':
      return 'Block'
    default:
      return 'Review manually'
  }
}

