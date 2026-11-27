export const ISSUE_CATEGORIES = [
  'Pothole',
  'Garbage',
  'Broken streetlight',
  'Water leakage',
  'Damaged footpath',
  'Drainage',
] as const

export type IssueCategory = (typeof ISSUE_CATEGORIES)[number]

export const OFFICIAL_STATUSES = [
  'REPORTED',
  'IN_PROGRESS',
  'MARKED_RESOLVED',
] as const

export type OfficialIssueStatus = (typeof OFFICIAL_STATUSES)[number]

export const EVIDENCE_ASSESSMENTS = [
  'NOT_ASSESSED',
  'APPARENT_IMPROVEMENT',
  'PARTIALLY_IMPROVED',
  'NO_CLEAR_IMPROVEMENT',
  'INCONCLUSIVE',
] as const

export type EvidenceAssessment = (typeof EVIDENCE_ASSESSMENTS)[number]

export type EvidenceSide = 'before' | 'after'

export interface EvidenceAsset {
  id: string
  url: string
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
  sizeBytes: number
  originalName: string
  uploadedAt: string
}

export type IssueTimelineEventType =
  | 'ISSUE_REPORTED'
  | 'ISSUE_DETAILS_UPDATED'
  | 'OFFICIAL_STATUS_CHANGED'
  | 'EVIDENCE_ASSESSMENT_UPDATED'
  | 'BEFORE_EVIDENCE_UPLOADED'
  | 'BEFORE_EVIDENCE_REPLACED'
  | 'AFTER_EVIDENCE_UPLOADED'
  | 'AFTER_EVIDENCE_REPLACED'

interface IssueTimelineEventBase {
  id: string
  occurredAt: string
}

export type IssueTimelineEvent =
  | (IssueTimelineEventBase & { type: 'ISSUE_REPORTED' })
  | (IssueTimelineEventBase & { type: 'ISSUE_DETAILS_UPDATED'; changedFields: string[] })
  | (IssueTimelineEventBase & {
    type: 'OFFICIAL_STATUS_CHANGED'
    fromOfficialStatus: OfficialIssueStatus
    toOfficialStatus: OfficialIssueStatus
  })
  | (IssueTimelineEventBase & {
    type: 'EVIDENCE_ASSESSMENT_UPDATED'
    fromEvidenceAssessment: EvidenceAssessment
    toEvidenceAssessment: EvidenceAssessment
  })
  | (IssueTimelineEventBase & {
    type: 'BEFORE_EVIDENCE_UPLOADED' | 'BEFORE_EVIDENCE_REPLACED' | 'AFTER_EVIDENCE_UPLOADED' | 'AFTER_EVIDENCE_REPLACED'
    evidenceId: string
    previousEvidenceId?: string
    originalName: string
  })

export interface CivicIssue {
  id: string
  title: string
  description: string
  category: IssueCategory
  location: string
  reportedAt: string
  updatedAt: string
  officialStatus: OfficialIssueStatus
  evidenceAssessment: EvidenceAssessment
  beforeEvidence: EvidenceAsset[]
  afterEvidence: EvidenceAsset[]
  timeline: IssueTimelineEvent[]
  isDemoData: boolean
}

export interface CreateCivicIssueInput {
  title: string
  description: string
  category: IssueCategory
  location: string
}

export type UpdateCivicIssueInput = Partial<CreateCivicIssueInput> & {
  officialStatus?: OfficialIssueStatus
  evidenceAssessment?: EvidenceAssessment
}

export interface IssueFilters {
  category?: IssueCategory
  status?: OfficialIssueStatus
}
