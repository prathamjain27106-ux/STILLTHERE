import type { EvidenceAssessment, OfficialIssueStatus } from '../types/issue'

const officialStatusLabels: Record<OfficialIssueStatus, string> = {
  REPORTED: 'Reported',
  IN_PROGRESS: 'In progress',
  MARKED_RESOLVED: 'Marked resolved',
}

const evidenceAssessmentLabels: Record<EvidenceAssessment, string> = {
  NOT_ASSESSED: 'Not assessed',
  APPARENT_IMPROVEMENT: 'Apparent improvement',
  PARTIALLY_IMPROVED: 'Partially improved',
  NO_CLEAR_IMPROVEMENT: 'No clear improvement',
  INCONCLUSIVE: 'Inconclusive',
}

export function formatOfficialStatus(status: OfficialIssueStatus): string {
  return officialStatusLabels[status]
}

export function formatEvidenceAssessment(assessment: EvidenceAssessment): string {
  return evidenceAssessmentLabels[assessment]
}

export function formatIssueDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function officialStatusTone(status: OfficialIssueStatus): 'green' | 'amber' | 'coral' {
  if (status === 'MARKED_RESOLVED') return 'green'
  if (status === 'IN_PROGRESS') return 'amber'
  return 'coral'
}
